import { homedir } from 'node:os'
import { basename, resolve, sep } from 'node:path'

const DEFAULTS = {
  workspaces: ['~/.dsh/muse'],
  bridgeLogPath: '~/.dsh/state/acp-bridge/shim.log',
  metadataDir: '~/.dsh/storages/session_projcache/sessions',
  statusUrl: 'http://127.0.0.1:8893/status.json',
  refreshMs: 2000,
  idleAfterMs: 120000,
  childMatchWindowMs: 300000,
  fetchTimeoutMs: 900,
  maxSessions: 500,
  transcriptPageSize: 80,
}

function expandPath(value) {
  if (typeof value !== 'string') return undefined
  const text = value.trim()
  if (!text) return undefined
  if (text === '~') return homedir()
  if (text.startsWith('~/')) return resolve(homedir(), text.slice(2))
  return resolve(text)
}

function integer(value, fallback, min, max) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return fallback
  return Math.min(max, Math.max(min, Math.floor(parsed)))
}

function pathList(value, fallback) {
  const source = value === undefined ? fallback : Array.isArray(value) ? value : [value]
  return [...new Set(source.map(expandPath).filter(Boolean))]
}

/** Normalize user configuration and supply safe defaults. */
export function normalizeConfig(input) {
  const raw = input && typeof input === 'object' && !Array.isArray(input) ? input : {}
  const workspaces = pathList(raw.workspaces, DEFAULTS.workspaces)
  const bridgeWorkspaces = pathList(raw.bridgeWorkspaces, workspaces)
  return {
    workspaces,
    bridgeWorkspaces,
    bridgeLogPath: expandPath(raw.bridgeLogPath) ?? expandPath(DEFAULTS.bridgeLogPath),
    metadataDir: expandPath(raw.metadataDir) ?? expandPath(DEFAULTS.metadataDir),
    statusUrl: typeof raw.statusUrl === 'string' && raw.statusUrl.trim()
      ? raw.statusUrl.trim()
      : DEFAULTS.statusUrl,
    refreshMs: integer(raw.refreshMs, DEFAULTS.refreshMs, 500, 60000),
    idleAfterMs: integer(raw.idleAfterMs, DEFAULTS.idleAfterMs, 5000, 86400000),
    childMatchWindowMs: integer(raw.childMatchWindowMs, DEFAULTS.childMatchWindowMs, 1000, 3600000),
    fetchTimeoutMs: integer(raw.fetchTimeoutMs, DEFAULTS.fetchTimeoutMs, 100, 10000),
    maxSessions: integer(raw.maxSessions, DEFAULTS.maxSessions, 1, 5000),
    transcriptPageSize: integer(raw.transcriptPageSize, DEFAULTS.transcriptPageSize, 10, 200),
  }
}

/** Return the first configured root that contains cwd. */
export function findWorkspace(cwd, roots) {
  if (typeof cwd !== 'string' || !cwd) return undefined
  const candidate = resolve(cwd)
  for (const root of roots) {
    if (candidate === root) return { root, cwd: candidate }
    if (candidate.startsWith(root.endsWith(sep) ? root : root + sep)) return { root, cwd: candidate }
  }
  return undefined
}

/** Short, readable workspace label for a session group. */
export function workspaceLabel(cwd) {
  return basename(cwd) || cwd
}
