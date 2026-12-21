import { stat, readFile } from 'node:fs/promises'
import { join } from 'node:path'

/**
 * Reads only the small projection cache file for one session.
 *
 * The JSONL session log remains the source of truth. This reader exists to
 * avoid reopening large compressed logs just to show their title and whether
 * a turn is open. It never writes.
 */
export class MetadataReader {
  constructor({ dir, onError, fs = { stat, readFile } }) {
    this.dir = dir
    this.onError = onError
    this.fs = fs
    this.paths = new Map()
    this.cache = new Map()
    this.warned = new Set()
  }

  candidates(id) {
    const names = [id + '.json']
    if (!id.startsWith('session-')) names.push('session-' + id + '.json')
    return names.map(name => join(this.dir, name))
  }

  async locate(id) {
    const known = this.paths.get(id)
    if (known) return known
    for (const candidate of this.candidates(id)) {
      try {
        const info = await this.fs.stat(candidate)
        if (info.isFile()) {
          this.paths.set(id, candidate)
          return candidate
        }
      } catch (error) {
        if (error?.code !== 'ENOENT' && error?.code !== 'ENOTDIR') throw error
      }
    }
    return undefined
  }

  async read(id) {
    let path
    try {
      path = await this.locate(id)
    } catch (error) {
      return this.failure(id, error, true)
    }
    if (!path) return { ok: false, missing: true }

    let info
    try {
      info = await this.fs.stat(path)
    } catch (error) {
      this.paths.delete(id)
      if (error?.code === 'ENOENT') return { ok: false, missing: true }
      return this.failure(id, error, true)
    }

    const cached = this.cache.get(id)
    if (cached && cached.path === path && cached.mtimeMs === info.mtimeMs && cached.size === info.size) {
      return cached.value
    }

    let text
    try {
      text = await this.fs.readFile(path, 'utf8')
    } catch (error) {
      if (error?.code === 'ENOENT') {
        this.paths.delete(id)
        return { ok: false, missing: true }
      }
      return this.failure(id, error, true)
    }

    let value
    try {
      const parsed = JSON.parse(text)
      const rows = parsed?.record?.rows ?? {}
      const titleSnapshot = rows?.titleSnapshot?.val
      const directTitle = rows?.title?.val
      const title = typeof titleSnapshot?.title === 'string' && titleSnapshot.title.trim()
        ? titleSnapshot.title
        : typeof directTitle === 'string' && directTitle.trim()
          ? directTitle
          : ''
      const titleUpdatedAt = Number(titleSnapshot?.updatedAt)
      const boundary = rows?.turnBoundary?.val
      value = {
        ok: true,
        title: title.slice(0, 500),
        titleUpdatedAt: Number.isFinite(titleUpdatedAt) && titleUpdatedAt > 0 ? titleUpdatedAt : null,
        turnOpen: Boolean(boundary && typeof boundary === 'object' && boundary.openTurnStartSeq != null),
        mtimeMs: info.mtimeMs,
        size: info.size,
      }
      this.warned.delete(id + ':' + path)
    } catch (error) {
      this.cache.set(id, { path, mtimeMs: info.mtimeMs, size: info.size, value: { ok: false, invalid: true, mtimeMs: info.mtimeMs } })
      const key = id + ':' + path + ':' + info.mtimeMs + ':' + info.size
      if (this.onError && !this.warned.has(key)) {
        this.warned.add(key)
        this.onError(id, error)
      }
      return { ok: false, invalid: true, mtimeMs: info.mtimeMs }
    }

    this.cache.set(id, { path, mtimeMs: info.mtimeMs, size: info.size, value })
    return value
  }

  failure(id, error, report) {
    if (report && this.onError) {
      const key = id + ':stat'
      if (!this.warned.has(key)) {
        this.warned.add(key)
        this.onError(id, error)
      }
    }
    return { ok: false, invalid: true }
  }
}
