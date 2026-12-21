import test from 'node:test'
import assert from 'node:assert/strict'
import {
  applyLiveness,
  parseAcpChildren,
  parseBridgeLog,
  parseEtime,
  matchOpenBlocks,
} from '../lib/bridge.js'

test('ps elapsed-time strings convert to milliseconds', () => {
  assert.equal(parseEtime('00:42'), 42000)
  assert.equal(parseEtime('01:02:03'), 3723000)
  assert.equal(parseEtime('2-03:04:05'), 183845000)
  assert.equal(parseEtime('12:99'), null)
  assert.equal(parseEtime('not a duration'), null)
})

test('bridge log parsing keeps connection session ids and closes the newest block', () => {
  const log = parseBridgeLog([
    '[bridge] connect 2026-01-01T00:00:00.000Z from 127.0.0.1',
    '[bridge] session one 2026-01-01T00:00:01.000Z',
    '[bridge] connect 2026-01-01T00:00:10.000Z from 127.0.0.1',
    '[bridge] session two 2026-01-01T00:00:11.000Z',
    '[bridge] session two 2026-01-01T00:00:12.000Z',
    '[bridge] disconnect 2026-01-01T00:00:20.000Z',
    '[acp-child] other log line',
  ].join('\n'))

  assert.deepEqual(log.openBlocks, [{ connectedAt: Date.parse('2026-01-01T00:00:00.000Z'), sessions: ['one'] }])
  assert.deepEqual([...log.seen].sort(), ['one', 'two'])
  assert.equal(log.lastDisconnectAt, Date.parse('2026-01-01T00:00:20.000Z'))
  assert.equal(log.counts.sessions, 3)
})

test('status child parsing uses the approximate process start time', () => {
  const now = 1_000_000_000_000
  const children = parseAcpChildren(['123 02:00 dsh --profile acp'], now)
  assert.equal(children.length, 1)
  assert.equal(children[0].pid, 123)
  assert.equal(children[0].startAt, now - 120000)
  assert.equal(children[0].elapsedMs, 120000)
})

test('open connections match live children only inside the time window', () => {
  const connectedAt = 1_000_000_000_000
  const log = {
    openBlocks: [
      { connectedAt, sessions: ['a'] },
      { connectedAt: connectedAt - 600000, sessions: ['stale'] },
    ],
  }
  const children = [
    { pid: 456, etime: '00:10', elapsedMs: 10000, startAt: connectedAt + 1000 },
  ]
  const match = matchOpenBlocks(log, children, 300000)
  assert.equal(match.liveConnectionCount, 1)
  assert.deepEqual([...match.activeById.keys()], ['a'])
  assert.equal(match.activeById.get('a').pid, 456)
  assert.equal(match.staleBlocks.length, 1)
  assert.ok(match.openSessionIds.has('stale'))
})

test('liveness derivation handles running, finished, stale, idle, and unknown', () => {
  const now = 1_000_000_000_000
  const base = {
    id: 'a',
    turnOpen: false,
    lastActivityAt: now - 1000,
    startedAt: now - 60000,
  }
  const context = {
    activeById: new Map([['a', { pid: 1, etime: '01:00', elapsedMs: 60000 }]]),
    openSessionIds: new Set(['a', 'stale']),
    logOk: true,
    statusOk: true,
    bridgeSeen: true,
    liveIds: new Set(),
    now,
    idleAfterMs: 120000,
  }
  assert.deepEqual(applyLiveness(base, context).state, 'running')
  assert.deepEqual(applyLiveness(base, context).child.pid, 1)

  assert.equal(applyLiveness({ ...base, id: 'b' }, { ...context, activeById: new Map() }).state, 'finished')
  assert.equal(applyLiveness({ ...base, id: 'stale' }, { ...context, activeById: new Map() }).state, 'unknown')
  assert.equal(applyLiveness({ ...base, id: 'stale' }, { ...context, activeById: new Map() }).stale, true)
  assert.equal(applyLiveness({ ...base, id: 'never' }, { ...context, activeById: new Map(), openSessionIds: new Set(), bridgeSeen: false }).state, 'idle')
  assert.equal(
    applyLiveness({ ...base, id: 'never' }, { ...context, activeById: new Map(), openSessionIds: new Set(), bridgeSeen: false, logOk: false, statusOk: false }).state,
    'unknown',
  )
  assert.equal(
    applyLiveness({ ...base, turnOpen: true, id: 'live' }, { ...context, activeById: new Map(), openSessionIds: new Set(), liveIds: new Set(['live']), bridgeSeen: false }).state,
    'running',
  )
})
