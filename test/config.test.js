import test from 'node:test'
import assert from 'node:assert/strict'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { findWorkspace, normalizeConfig, workspaceLabel } from '../lib/config.js'

test('configuration expands home paths and applies safe defaults', () => {
  const config = normalizeConfig({ workspaces: ['~/work/a', '~/work/a', '/tmp/b'], refreshMs: 1 })
  assert.deepEqual(config.workspaces, [join(homedir(), 'work/a'), '/tmp/b'])
  assert.deepEqual(config.bridgeWorkspaces, config.workspaces)
  assert.equal(config.refreshMs, 500)
  assert.equal(config.statusUrl, 'http://127.0.0.1:8893/status.json')
  assert.ok(config.transcriptPageSize >= 10)
})

test('workspace matching respects path boundaries', () => {
  assert.deepEqual(findWorkspace('/work/muse/sub', ['/work/muse']), { root: '/work/muse', cwd: '/work/muse/sub' })
  assert.equal(findWorkspace('/work/musical', ['/work/muse']), undefined)
  assert.equal(workspaceLabel('/work/muse'), 'muse')
})
