import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { AcpWatch } from '../lib/watch.js'

function iso(value) {
  return new Date(value).toISOString()
}

async function setup(t, options = {}) {
  const dir = await mkdtemp(join(tmpdir(), 'acp-watch-'))
  const workspace = join(dir, 'muse')
  const metadataDir = join(dir, 'metadata')
  const bridgeLogPath = join(dir, 'shim.log')
  const sessionLog = join(dir, 'session.jsonl')
  await mkdir(workspace, { recursive: true })
  await mkdir(metadataDir, { recursive: true })
  await writeFile(sessionLog, 'log placeholder')

  const clock = Date.now() + 2000
  const snapshots = []
  const live = []
  const warnings = []
  let childrenList = options.children ?? []
  let seq = 0

  const metadataText = (title, open = false) => JSON.stringify({
    version: 7,
    record: {
      identity: { cwd: workspace, createdAt: clock - 600000 },
      rows: {
        title: { val: title },
        titleSnapshot: { val: { title, updatedAt: clock - 1000 } },
        turnBoundary: { val: { openTurnStartSeq: open ? 4 : null } },
      },
    },
  })

  const persistence = { list: async () => snapshots.slice() }
  let titleCalls = 0
  const query = {
    readTitleSnapshot: async id => {
      titleCalls += 1
      return { title: { title: 'Fallback ' + id } }
    },
  }
  const sessions = { list: () => live.map(id => ({ id })) }
  const fetchImpl = async () => {
    if (options.failStatus) throw new Error('connection refused')
    return { ok: true, json: async () => ({ acpChildren: childrenList }) }
  }
  const logger = { warn: message => warnings.push(message), info() {}, error() {} }

  const addSnapshot = (id, createdAt = clock - 5000) => {
    seq += 1
    const value = {
      header: { version: 4, id, cwd: workspace, createdAt, isSeeded: false },
      revision: 'rev-' + seq,
      formatStatus: 'current',
      sizeBytes: 7,
      location: { kind: 'jsonl', path: sessionLog },
    }
    snapshots.push(value)
    return value
  }
  const writeMetadata = async (id, title, open = false) => {
    await writeFile(join(metadataDir, id + '.json'), metadataText(title, open))
  }

  const watch = new AcpWatch({
    persistence,
    query,
    sessions,
    config: {
      workspaces: [workspace],
      bridgeLogPath,
      metadataDir,
      statusUrl: 'http://127.0.0.1:1/test-status',
      refreshMs: 2000,
    },
    logger,
    fetchImpl,
    now: () => clock,
    setIntervalImpl: () => ({ unref() {} }),
    clearIntervalImpl: () => {},
  })

  t.after(() => rm(dir, { recursive: true, force: true }))
  return {
    dir,
    workspace,
    metadataDir,
    bridgeLogPath,
    sessionLog,
    clock,
    snapshots,
    live,
    warnings,
    watch,
    addSnapshot,
    writeMetadata,
    setChildren: value => { childrenList = value },
    getTitleCalls: () => titleCalls,
  }
}

test('new sessions appear, run with a matched child, and finish after disconnect', async t => {
  const f = await setup(t)
  f.addSnapshot('s1')
  await f.writeMetadata('s1', 'Session one')
  const connectAt = f.clock - 120000
  await writeFile(
    f.bridgeLogPath,
    '[bridge] connect ' + iso(connectAt) + ' from 127.0.0.1\n' +
      '[bridge] session s1 ' + iso(f.clock - 60000) + '\n',
  )
  f.setChildren(['123 02:00 dsh --profile acp'])

  const first = await f.watch.refresh('test')
  assert.equal(first.sessions.length, 1)
  const row = first.sessions[0]
  assert.equal(row.id, 's1')
  assert.equal(row.title, 'Session one')
  assert.equal(row.origin, 'bridge')
  assert.equal(row.state, 'running')
  assert.equal(row.child.pid, 123)
  assert.equal(first.summary.running, 1)
  assert.equal(first.summary.acpChildren, 1)
  assert.equal(first.health.store.ok, true)
  assert.equal(first.health.bridge.ok, true)
  assert.equal(first.health.log.ok, true)
  assert.ok(Number.isFinite(first.timings.totalMs))

  await writeFile(
    f.bridgeLogPath,
    '[bridge] connect ' + iso(connectAt) + ' from 127.0.0.1\n' +
      '[bridge] session s1 ' + iso(f.clock - 60000) + '\n' +
      '[bridge] disconnect ' + iso(f.clock - 1000) + '\n',
  )
  f.setChildren([])
  const second = await f.watch.refresh('test')
  assert.equal(second.sessions[0].state, 'finished')
  assert.equal(second.sessions[0].child, null)
  assert.equal(second.summary.running, 0)
  assert.equal(second.summary.finished, 1)

  f.addSnapshot('s2')
  await f.writeMetadata('s2', 'A second session')
  const third = await f.watch.refresh('test')
  assert.equal(third.sessions.length, 2)
  const newlySeen = third.sessions.find(item => item.id === 's2')
  assert.equal(newlySeen.title, 'A second session')
  assert.equal(newlySeen.state, 'idle')
  assert.equal(newlySeen.origin, 'other')
  assert.ok(first.generatedAt >= f.clock)
})

test('unchanged sessions reuse metadata reads on the next refresh', async t => {
  const f = await setup(t)
  f.addSnapshot('s1')
  await f.writeMetadata('s1', 'Stable')
  await f.writeMetadata('s2', 'Also stable')
  f.addSnapshot('s2')
  await f.watch.refresh('test')

  let reads = 0
  const original = f.watch.metadata.fs.readFile
  f.watch.metadata.fs.readFile = async (...args) => {
    reads += 1
    return original(...args)
  }
  await f.watch.refresh('test')
  assert.equal(reads, 0)
  assert.equal(f.watch.getSnapshot().sessions.length, 2)
})

test('corrupt metadata skips the bad fields, logs once, and serves other sessions', async t => {
  const f = await setup(t)
  f.addSnapshot('good')
  await f.writeMetadata('good', 'Good session')
  f.addSnapshot('bad')
  await writeFile(join(f.metadataDir, 'bad.json'), '{oops')
  await f.writeMetadata('later', 'Later session')

  const first = await f.watch.refresh('test')
  assert.equal(first.sessions.length, 2)
  const bad = first.sessions.find(item => item.id === 'bad')
  assert.equal(bad.metadataUnreadable, true)
  assert.equal(bad.title, 'Fallback bad')
  const good = first.sessions.find(item => item.id === 'good')
  assert.equal(good.title, 'Good session')
  assert.equal(f.warnings.filter(line => line.includes('session bad: projection metadata is unreadable')).length, 1)

  await f.watch.refresh('test')
  assert.equal(f.warnings.filter(line => line.includes('session bad: projection metadata is unreadable')).length, 1)

  f.addSnapshot('later-2')
  await f.writeMetadata('later-2', 'Still served')
  const more = await f.watch.refresh('test')
  assert.ok(more.sessions.some(item => item.id === 'later-2' && item.title === 'Still served'))
})

test('missing log and unavailable status produce unknown state without a crash', async t => {
  const f = await setup(t, { failStatus: true })
  f.addSnapshot('s1')
  await f.writeMetadata('s1', 'No bridge')
  const snapshot = await f.watch.refresh('test')
  assert.equal(snapshot.sessions[0].state, 'unknown')
  assert.ok(snapshot.warnings.includes('bridge-status-unavailable'))
  assert.ok(snapshot.warnings.includes('bridge-log-unavailable'))
  assert.equal(snapshot.health.log.ok, false)
  assert.equal(snapshot.health.bridge.ok, false)
})

test('an old orphan connection does not keep a finished session stale', async t => {
  const f = await setup(t)
  f.addSnapshot('s1')
  await f.writeMetadata('s1', 'Finished after reconnect')
  await writeFile(
    f.bridgeLogPath,
    '[bridge] connect ' + iso(f.clock - 300000) + ' from 127.0.0.1\n' +
      '[bridge] session s1 ' + iso(f.clock - 290000) + '\n' +
      '[bridge] connect ' + iso(f.clock - 120000) + ' from 127.0.0.1\n' +
      '[bridge] session s1 ' + iso(f.clock - 60000) + '\n' +
      '[bridge] disconnect ' + iso(f.clock - 1000) + '\n',
  )
  f.setChildren([])
  const snapshot = await f.watch.refresh('test')
  assert.equal(snapshot.sessions[0].state, 'finished')
  assert.equal(snapshot.sessions[0].stale, false)
  assert.equal(snapshot.warnings.includes('stale-connection'), false)
})

test('reading the store does not alter session metadata, log, or projection files', async t => {
  const f = await setup(t)
  f.addSnapshot('s1')
  await f.writeMetadata('s1', 'Untouched')
  await writeFile(f.bridgeLogPath, '[bridge] disconnect ' + iso(f.clock) + '\n')
  const paths = [f.sessionLog, f.bridgeLogPath, join(f.metadataDir, 's1.json')]
  const before = await Promise.all(paths.map(async path => ({
    path,
    data: await readFile(path, 'utf8'),
    info: await stat(path),
  })))
  await f.watch.refresh('test')
  await f.watch.refresh('test')
  const after = await Promise.all(paths.map(async path => ({
    path,
    data: await readFile(path, 'utf8'),
    info: await stat(path),
  })))
  for (let index = 0; index < paths.length; index += 1) {
    assert.equal(after[index].data, before[index].data)
    assert.equal(after[index].info.size, before[index].info.size)
    assert.equal(after[index].info.mtimeMs, before[index].info.mtimeMs)
  }
})
