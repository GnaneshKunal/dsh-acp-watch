import { readFile, stat } from 'node:fs/promises'
import { performance } from 'node:perf_hooks'
import {
  applyLiveness,
  emptyBridgeLog,
  matchOpenBlocks,
  parseAcpChildren,
  parseBridgeLog,
} from './bridge.js'
import { findWorkspace, normalizeConfig, workspaceLabel } from './config.js'
import { MetadataReader } from './metadata.js'

const PLUGIN = 'acp-watch'

function nowMs() {
  return Date.now()
}

function round(value) {
  return Math.round(value * 10) / 10
}

function errorText(error) {
  if (error instanceof Error) return error.message
  return String(error)
}

export class AcpWatch {
  constructor({
    persistence,
    query,
    sessions,
    config,
    logger = console,
    fetchImpl = globalThis.fetch,
    fs = { stat, readFile },
    now = nowMs,
    setIntervalImpl = setInterval,
    clearIntervalImpl = clearInterval,
  }) {
    this.persistence = persistence
    this.query = query
    this.sessions = sessions
    this.config = normalizeConfig(config)
    this.logger = logger
    this.fetchImpl = fetchImpl
    this.fs = fs
    this.now = now
    this.setIntervalImpl = setIntervalImpl
    this.clearIntervalImpl = clearIntervalImpl
    this.metadata = new MetadataReader({
      dir: this.config.metadataDir,
      onError: (id, error) => {
        this.logOnce('metadata:' + id, `session ${id}: projection metadata is unreadable (${errorText(error)})`)
      },
    })
    this.timer = null
    this.current = null
    this.initial = null
    this.snapshot = null
    this.startedAt = now()
    this.records = new Map()
    this.titleFallbacks = new Map()
    this.logCache = null
    this.bridgeSeen = new Set()
    this.logged = new Set()
  }

  logOnce(key, message) {
    if (this.logged.has(key)) return
    this.logged.add(key)
    try {
      this.logger.warn(`${PLUGIN}: ${message}`)
    } catch {
      // Logging must never break the watcher.
    }
  }

  clearLogOnce(key) {
    this.logged.delete(key)
  }

  start() {
    if (this.timer) return
    this.timer = this.setIntervalImpl(() => {
      void this.refresh('timer')
    }, this.config.refreshMs)
    this.timer?.unref?.()
    this.initial = this.refresh('startup')
  }

  stop() {
    if (this.timer) this.clearIntervalImpl(this.timer)
    this.timer = null
  }

  refresh(reason = 'manual') {
    if (this.current) return this.current
    let promise
    promise = this.doRefresh(reason)
      .catch(error => {
        this.logOnce('refresh', `refresh failed (${errorText(error)})`)
        if (this.snapshot) return this.snapshot
        this.snapshot = this.emptySnapshot(error)
        return this.snapshot
      })
      .finally(() => {
        if (this.current === promise) this.current = null
      })
    this.current = promise
    return promise
  }

  async ensureInitial() {
    if (this.snapshot) return this.snapshot
    if (this.initial) return this.initial
    return this.refresh('request')
  }

  getSnapshot() {
    return this.snapshot
  }

  getSession(id) {
    return this.snapshot?.sessions?.find(row => row.id === id)
  }

  async readBridgeLog() {
    const path = this.config.bridgeLogPath
    try {
      const info = await this.fs.stat(path)
      if (this.logCache && this.logCache.mtimeMs === info.mtimeMs && this.logCache.size === info.size) {
        return { ok: true, model: this.logCache.model }
      }
      const text = await this.fs.readFile(path, 'utf8')
      const model = parseBridgeLog(text)
      this.logCache = { mtimeMs: info.mtimeMs, size: info.size, model }
      this.clearLogOnce('bridge-log')
      return { ok: true, model }
    } catch (error) {
      if (error?.code === 'ENOENT') {
        this.logCache = null
        this.logOnce('bridge-log', 'bridge log is missing; liveness falls back to the status endpoint')
        return { ok: false, reason: 'missing', model: emptyBridgeLog() }
      }
      this.logCache = null
      this.logOnce('bridge-log', `bridge log is unreadable (${errorText(error)})`)
      return { ok: false, reason: 'unreadable', model: emptyBridgeLog() }
    }
  }

  async readBridgeStatus(now) {
    if (typeof this.fetchImpl !== 'function') return { ok: false, children: [], reason: 'unavailable' }
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), this.config.fetchTimeoutMs)
    try {
      const response = await this.fetchImpl(this.config.statusUrl, {
        signal: controller.signal,
        headers: { accept: 'application/json' },
      })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const value = await response.json()
      if (!value || !Array.isArray(value.acpChildren)) throw new Error('invalid status payload')
      this.clearLogOnce('bridge-status')
      return { ok: true, children: parseAcpChildren(value.acpChildren, now), reason: null }
    } catch (error) {
      this.logOnce('bridge-status', `bridge status is unavailable (${errorText(error)})`)
      return { ok: false, children: [], reason: error?.name === 'AbortError' ? 'timeout' : 'unavailable' }
    } finally {
      clearTimeout(timer)
    }
  }

  async titleFallback(snapshot, now) {
    const id = snapshot.header.id
    const revision = String(snapshot.revision ?? '')
    const previous = this.titleFallbacks.get(id)
    if (previous && previous.revision === revision && (previous.title || now - previous.triedAt < 10000)) {
      return previous.title
    }
    let title = ''
    try {
      const result = await this.query.readTitleSnapshot(id)
      title = typeof result?.title?.title === 'string' ? result.title.title.slice(0, 500) : ''
    } catch (error) {
      this.logOnce('title:' + id, `session ${id}: title fallback failed (${errorText(error)})`)
    }
    this.titleFallbacks.set(id, { revision, title, triedAt: now })
    return title
  }

  async doRefresh(reason) {
    const startedAt = this.now()
    const totalStart = performance.now()
    const bridgePromise = Promise.all([this.readBridgeLog(), this.readBridgeStatus(startedAt)])

    const listStart = performance.now()
    let snapshots = []
    let listError = null
    try {
      snapshots = await this.persistence.list()
    } catch (error) {
      listError = error
      this.logOnce('store', `cannot list stored sessions (${errorText(error)})`)
    }
    const listMs = performance.now() - listStart

    if (listError) {
      const [logResult, statusResult] = await bridgePromise
      return this.storeFailureSnapshot({ now: startedAt, listError, listMs, logResult, statusResult })
    }
    this.clearLogOnce('store')

    const metadataStart = performance.now()
    let liveIds = new Set()
    try {
      liveIds = new Set((this.sessions.list() ?? []).map(session => session.id))
    } catch (error) {
      this.logOnce('live-sessions', `cannot read live sessions (${errorText(error)})`)
    }

    const selected = []
    for (const snapshot of Array.isArray(snapshots) ? snapshots : []) {
      const header = snapshot?.header
      if (!header?.id || typeof header.cwd !== 'string') continue
      if (!findWorkspace(header.cwd, this.config.workspaces)) continue
      selected.push(snapshot)
    }
    selected.sort((left, right) => Number(right.header.createdAt ?? 0) - Number(left.header.createdAt ?? 0))
    const capped = selected.slice(0, this.config.maxSessions)
    const wasCapped = selected.length > capped.length

    const records = await Promise.all(capped.map(snapshot => this.buildRecord(snapshot, liveIds, startedAt)))
    this.records = new Map(records.map(record => [record.id, record]))
    const metadataMs = performance.now() - metadataStart

    const [logResult, statusResult] = await bridgePromise
    const logOk = Boolean(logResult?.ok)
    const statusOk = Boolean(statusResult?.ok)
    const log = logOk ? logResult.model : emptyBridgeLog()
    const children = statusOk ? statusResult.children : []
    if (logOk) this.bridgeSeen = new Set(log.seen)

    const match = logOk && statusOk
      ? matchOpenBlocks(log, children, this.config.childMatchWindowMs)
      : {
          matches: [],
          staleBlocks: logOk ? log.openBlocks.map((block, index) => ({ index, ...block })) : [],
          activeById: new Map(),
          openSessionIds: new Set(log.openBlocks.flatMap(block => block.sessions)),
          liveConnectionCount: 0,
          openConnectionCount: log.openBlocks.length,
        }
    // An open block can survive a missed disconnect line. A session whose last
    // log record predates the latest disconnect is history, not a live claim.
    const lastDisconnectAt = log.lastDisconnectAt ?? 0
    const recentOpenSessionIds = new Set(
      [...match.openSessionIds].filter(id => (log.lastSessionAt.get(id) ?? 0) > lastDisconnectAt),
    )

    const rows = records.map(record => {
      const bridgeSeen = Boolean(findWorkspace(record.cwd, this.config.bridgeWorkspaces)) && this.bridgeSeen.has(record.id)
      const withLiveness = applyLiveness(record, {
        activeById: match.activeById,
        openSessionIds: recentOpenSessionIds,
        logOk,
        statusOk,
        bridgeSeen,
        liveIds,
        now: startedAt,
        idleAfterMs: this.config.idleAfterMs,
      })
      const origin = bridgeSeen ? 'bridge' : liveIds.has(record.id) ? 'gui' : 'other'
      return {
        id: withLiveness.id,
        title: withLiveness.title,
        cwd: withLiveness.cwd,
        workspace: workspaceLabel(withLiveness.cwd),
        origin,
        state: withLiveness.state,
        stale: withLiveness.stale,
        startedAt: withLiveness.startedAt,
        lastActivityAt: withLiveness.lastActivityAt,
        child: withLiveness.child,
        live: liveIds.has(record.id),
        turnOpen: withLiveness.turnOpen,
        metadataUnreadable: withLiveness.metadataUnreadable,
        logPath: withLiveness.logPath,
      }
    })
    rows.sort((left, right) => Number(right.lastActivityAt ?? 0) - Number(left.lastActivityAt ?? 0) || left.id.localeCompare(right.id))

    const workspaces = [...new Set(rows.map(row => row.cwd))]
      .map(path => ({ path, label: workspaceLabel(path), count: rows.filter(row => row.cwd === path).length }))
      .sort((left, right) => left.label.localeCompare(right.label) || left.path.localeCompare(right.path))

    const warnings = []
    if (!statusOk) warnings.push('bridge-status-unavailable')
    if (!logOk) warnings.push('bridge-log-unavailable')
    if (wasCapped) warnings.push('session-limit-reached')
    if (match.staleBlocks.some(block => block.sessions.some(id => recentOpenSessionIds.has(id)))) {
      warnings.push('stale-connection')
    }
    if (match.matches.length === 0 && children.length > 0) warnings.push('unmatched-child')

    const stateCounts = { running: 0, idle: 0, finished: 0, unknown: 0 }
    for (const row of rows) stateCounts[row.state] += 1
    const originCounts = { bridge: 0, gui: 0, other: 0 }
    for (const row of rows) originCounts[row.origin] += 1

    const snapshot = {
      version: 1,
      generatedAt: startedAt,
      refreshMs: this.config.refreshMs,
      watching: this.config.workspaces.map(path => ({ path, label: workspaceLabel(path) })),
      workspaces,
      sessions: rows,
      summary: {
        total: rows.length,
        ...stateCounts,
        origins: originCounts,
        acpChildren: children.length,
        openConnections: match.openConnectionCount,
        liveConnections: match.liveConnectionCount,
        matchedChildren: match.matches.length,
      },
      health: {
        store: { ok: true },
        bridge: { ok: statusOk, reason: statusResult?.reason ?? null },
        log: { ok: logOk, reason: logResult?.reason ?? null },
      },
      warnings,
      timings: {
        listMs: round(listMs),
        metadataMs: round(metadataMs),
        bridgeMs: round(performance.now() - totalStart - listMs - metadataMs),
        totalMs: round(performance.now() - totalStart),
      },
    }
    this.snapshot = snapshot
    return snapshot
  }

  async buildRecord(snapshot, liveIds, now) {
    const header = snapshot.header
    const id = header.id
    const previous = this.records.get(id)
    const revision = String(snapshot.revision ?? '')
    const changed = !previous || previous.revision !== revision || previous.cwd !== header.cwd

    let logMtimeMs = previous?.logMtimeMs ?? null
    if (changed && typeof snapshot.location?.path === 'string') {
      try {
        logMtimeMs = (await this.fs.stat(snapshot.location.path)).mtimeMs
      } catch (error) {
        this.logOnce('log-stat:' + id, `session ${id}: session log metadata is unreadable (${errorText(error)})`)
      }
    }

    let metadata = { ok: false, missing: true }
    try {
      metadata = await this.metadata.read(id)
    } catch (error) {
      this.logOnce('metadata:' + id, `session ${id}: projection metadata is unreadable (${errorText(error)})`)
    }
    const metadataUnreadable = Boolean(metadata?.invalid)
    let title = metadata?.ok ? metadata.title : ''
    if (!title) title = await this.titleFallback(snapshot, now)
    if (!title && previous?.title) title = previous.title
    const createdAt = Number(header.createdAt)
    const startedAt = Number.isFinite(createdAt) ? createdAt : null
    let lastActivityAt = startedAt
    for (const value of [logMtimeMs, metadata?.mtimeMs, metadata?.titleUpdatedAt]) {
      if (Number.isFinite(value) && value > 0 && (lastActivityAt === null || value > lastActivityAt)) {
        lastActivityAt = value
      }
    }

    return {
      id,
      revision,
      title,
      cwd: header.cwd,
      startedAt,
      lastActivityAt,
      turnOpen: Boolean(metadata?.ok && metadata.turnOpen),
      metadataUnreadable,
      logPath: typeof snapshot.location?.path === 'string' ? snapshot.location.path : null,
      logMtimeMs,
      live: liveIds.has(id),
    }
  }

  storeFailureSnapshot({ now, listError, listMs, logResult, statusResult }) {
    const previous = this.snapshot
    const warnings = new Set(previous?.warnings ?? [])
    warnings.add('store-unavailable')
    if (!logResult?.ok) warnings.add('bridge-log-unavailable')
    if (!statusResult?.ok) warnings.add('bridge-status-unavailable')
    const snapshot = {
      version: 1,
      generatedAt: now,
      refreshMs: this.config.refreshMs,
      watching: this.config.workspaces.map(path => ({ path, label: workspaceLabel(path) })),
      workspaces: previous?.workspaces ?? [],
      sessions: previous?.sessions ?? [],
      summary: previous?.summary ?? {
        total: 0,
        running: 0,
        idle: 0,
        finished: 0,
        unknown: 0,
        origins: { bridge: 0, gui: 0, other: 0 },
        acpChildren: statusResult?.children?.length ?? 0,
        openConnections: 0,
        liveConnections: 0,
        matchedChildren: 0,
      },
      health: {
        store: { ok: false },
        bridge: { ok: Boolean(statusResult?.ok), reason: statusResult?.reason ?? null },
        log: { ok: Boolean(logResult?.ok), reason: logResult?.reason ?? null },
      },
      warnings: [...warnings],
      timings: { listMs: round(listMs), metadataMs: 0, bridgeMs: 0, totalMs: round(listMs) },
    }
    this.snapshot = snapshot
    return snapshot
  }

  emptySnapshot(error) {
    return {
      version: 1,
      generatedAt: this.now(),
      refreshMs: this.config.refreshMs,
      watching: this.config.workspaces.map(path => ({ path, label: workspaceLabel(path) })),
      workspaces: [],
      sessions: [],
      summary: {
        total: 0,
        running: 0,
        idle: 0,
        finished: 0,
        unknown: 0,
        origins: { bridge: 0, gui: 0, other: 0 },
        acpChildren: 0,
        openConnections: 0,
        liveConnections: 0,
        matchedChildren: 0,
      },
      health: {
        store: { ok: false },
        bridge: { ok: false, reason: 'unavailable' },
        log: { ok: false, reason: 'unavailable' },
      },
      warnings: ['store-unavailable'],
      timings: { listMs: 0, metadataMs: 0, bridgeMs: 0, totalMs: 0 },
      error: errorText(error),
    }
  }
}
