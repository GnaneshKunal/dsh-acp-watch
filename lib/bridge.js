const PREFIX = '[bridge] '

function toTime(text) {
  const value = Date.parse(text)
  return Number.isFinite(value) ? value : undefined
}

/** Convert the `ps` etime family (`MM:SS`, `HH:MM:SS`, `DD-HH:MM:SS`) to milliseconds. */
export function parseEtime(value) {
  if (typeof value !== 'string') return null
  const text = value.trim()
  if (!text) return null
  const dash = text.indexOf('-')
  const days = dash === -1 ? 0 : Number(text.slice(0, dash))
  const clock = dash === -1 ? text : text.slice(dash + 1)
  const parts = clock.split(':').map(Number)
  if (!Number.isFinite(days) || parts.some(part => !Number.isFinite(part))) return null
  let hours = 0
  let minutes
  let seconds
  if (parts.length === 2) {
    ;[minutes, seconds] = parts
  } else if (parts.length === 3) {
    ;[hours, minutes, seconds] = parts
  } else {
    return null
  }
  if (parts.some(part => part < 0) || seconds >= 60 || minutes >= 60) return null
  return (((days * 24 + hours) * 60 + minutes) * 60 + seconds) * 1000
}

/** Parse the `acpChildren` strings from the loopback status endpoint. */
export function parseAcpChildren(list, now) {
  if (!Array.isArray(list)) return []
  const children = []
  for (const item of list) {
    let pid
    let etime
    if (typeof item === 'string') {
      const match = /^\s*(\d+)\s+(\S+)(?:\s+(.*))?$/.exec(item)
      if (!match) continue
      pid = Number(match[1])
      etime = match[2]
    } else if (item && typeof item === 'object') {
      pid = Number(item.pid)
      etime = typeof item.etime === 'string' ? item.etime : undefined
    }
    if (!Number.isInteger(pid) || pid <= 0) continue
    const elapsedMs = parseEtime(etime)
    children.push({
      pid,
      etime: etime ?? '',
      elapsedMs,
      startAt: elapsedMs === null ? null : now - elapsedMs,
    })
  }
  return children
}

/** Parse the bridge ledger lines. A disconnect closes the most recent open connection. */
export function parseBridgeLog(text) {
  const source = typeof text === 'string' ? text : ''
  const open = []
  const seen = new Set()
  const lastSessionAt = new Map()
  let lastConnectAt
  let lastDisconnectAt
  let lines = 0
  let connectLines = 0
  let disconnectLines = 0
  let sessionLines = 0

  for (const rawLine of source.split('\n')) {
    if (!rawLine.startsWith(PREFIX)) continue
    const line = rawLine.trimEnd()
    lines += 1
    if (line.startsWith(PREFIX + 'connect ')) {
      const at = toTime(line.slice(PREFIX.length + 'connect '.length).split(/\s+/)[0])
      connectLines += 1
      if (at !== undefined) lastConnectAt = at
      open.push({ connectedAt: at, sessions: new Set() })
    } else if (line.startsWith(PREFIX + 'disconnect ')) {
      disconnectLines += 1
      const at = toTime(line.slice(PREFIX.length + 'disconnect '.length).split(/\s+/)[0])
      if (at !== undefined) lastDisconnectAt = at
      open.pop()
    } else if (line.startsWith(PREFIX + 'session ')) {
      const rest = line.slice(PREFIX.length + 'session '.length)
      const space = rest.search(/\s/)
      const id = space === -1 ? rest : rest.slice(0, space)
      const at = space === -1 ? undefined : toTime(rest.slice(space + 1).split(/\s+/)[0])
      if (!id) continue
      sessionLines += 1
      seen.add(id)
      if (at !== undefined) lastSessionAt.set(id, at)
      if (open.length > 0 && at !== undefined) open[open.length - 1].sessions.add(id)
    }
  }

  return {
    openBlocks: open.map(block => ({
      connectedAt: block.connectedAt,
      sessions: [...block.sessions],
    })),
    seen,
    lastSessionAt,
    lastConnectAt,
    lastDisconnectAt,
    counts: { lines, connects: connectLines, disconnects: disconnectLines, sessions: sessionLines },
  }
}

/** An empty ledger model used when the bridge log is missing or unreadable. */
export function emptyBridgeLog() {
  return {
    openBlocks: [],
    seen: new Set(),
    lastSessionAt: new Map(),
    lastConnectAt: undefined,
    lastDisconnectAt: undefined,
    counts: { lines: 0, connects: 0, disconnects: 0, sessions: 0 },
  }
}

/**
 * Pair open bridge connections with live ACP child processes.
 *
 * Child elapsed time is rounded by ps, so this is a nearest-start-time match.
 * Connections without a plausible child remain stale and cannot assert that a
 * session is running.
 */
export function matchOpenBlocks(log, children, matchWindowMs) {
  const blocks = log.openBlocks.map((block, index) => ({
    index,
    connectedAt: block.connectedAt,
    sessions: block.sessions,
  }))
  const available = new Set(children.map((_, index) => index))
  const matches = []

  for (const block of blocks) {
    let best = -1
    let bestDistance = Number.POSITIVE_INFINITY
    if (block.connectedAt !== undefined) {
      for (const childIndex of available) {
        const startAt = children[childIndex].startAt
        if (startAt === null) continue
        const distance = Math.abs(startAt - block.connectedAt)
        if (distance < bestDistance) {
          bestDistance = distance
          best = childIndex
        }
      }
    }
    if (best !== -1 && bestDistance <= matchWindowMs) {
      available.delete(best)
      matches.push({ block, child: children[best], distanceMs: Math.round(bestDistance) })
    }
  }

  const matchedBlocks = new Set(matches.map(match => match.block.index))
  const activeById = new Map()
  const openSessionIds = new Set()
  for (const block of blocks) {
    for (const id of block.sessions) openSessionIds.add(id)
  }
  for (const match of matches) {
    for (const id of match.block.sessions) activeById.set(id, match.child)
  }

  return {
    matches,
    staleBlocks: blocks.filter(block => !matchedBlocks.has(block.index)),
    activeById,
    openSessionIds,
    liveConnectionCount: matches.length,
    openConnectionCount: blocks.length,
  }
}

/** Attach liveness-derived fields to one indexed session row. */
export function applyLiveness(row, context) {
  const {
    activeById,
    openSessionIds,
    logOk,
    statusOk,
    bridgeSeen,
    liveIds,
    now,
    idleAfterMs,
  } = context
  const child = activeById.get(row.id)
  let state
  let stale = false

  if (child) {
    state = 'running'
  } else if (liveIds.has(row.id)) {
    state = row.turnOpen ? 'running' : 'idle'
  } else if (openSessionIds.has(row.id)) {
    state = 'unknown'
    stale = true
  } else if (!logOk && !statusOk) {
    state = 'unknown'
  } else if (logOk && bridgeSeen) {
    state = 'finished'
  } else if (row.lastActivityAt !== null && now - row.lastActivityAt < idleAfterMs) {
    state = 'idle'
  } else {
    state = 'finished'
  }

  return {
    ...row,
    state,
    stale,
    child: child
      ? { pid: child.pid, etime: child.etime, elapsedMs: child.elapsedMs }
      : null,
  }
}
