import test from 'node:test'
import assert from 'node:assert/strict'
import { apply } from '../index.js'
import { normalizeQuery, searchSessions } from '../lib/search.js'

const hit = sessionId => ({
  sessionId,
  createdAt: 1,
  match: { field: 'response', seq: 3, time: 2, snippet: 'a needle here', highlights: [{ start: 2, end: 8 }] },
})

function fakeService(frames, enabled = true) {
  const calls = []
  return {
    calls,
    capabilities: () => ({ enabled, indexedFields: ['title', 'tool-result'], maxLimit: 20 }),
    async *stream(query, options) {
      calls.push({ query, options })
      yield* frames
    },
  }
}

test('queries the search service would reject are refused', () => {
  assert.equal(normalizeQuery('  hi '), 'hi')
  for (const bad of [null, '', '  ', 'a\0b', 'x'.repeat(501)]) assert.equal(normalizeQuery(bad), undefined)
})

test('search is limited to the watched sessions and reports index progress', async () => {
  const service = fakeService([
    { type: 'matches', items: [hit('a'), hit('outside')] },
    { type: 'done', hasMore: true, complete: false, progress: { state: 'indexing' } },
  ])
  const { signal } = new AbortController()
  const result = await searchSessions(service, { query: 'needle', sessionIds: ['a', 'b'], signal })
  assert.equal(service.calls[0].options.signal, signal)
  assert.deepEqual(service.calls[0].query, {
    query: 'needle',
    fields: ['title', 'tool-result'],
    includeSessionIds: ['a', 'b'],
    limit: 20,
  })
  assert.deepEqual(result.items, [
    { id: 'a', field: 'response', seq: 3, snippet: 'a needle here', highlights: [{ start: 2, end: 8 }] },
  ])
  assert.equal(result.available, true)
  assert.equal(result.hasMore, true)
  assert.equal(result.indexing, true)
})

test('a missing or disabled search service is reported as unavailable', async () => {
  for (const service of [undefined, fakeService([], false)]) {
    const result = await searchSessions(service, { query: 'x', sessionIds: ['a'] })
    assert.equal(result.available, false)
    assert.deepEqual(result.items, [])
  }
})

function searchRoute(service, { stored = [], warnings = [] } = {}) {
  const routes = new Map()
  apply({
    sessionPersistence: { list: async () => stored },
    sessionQuery: { readTitleSnapshot: async () => null },
    sessions: { list: () => [] },
    logger: { warn(message) { warnings.push(message) } },
    get: name => (name === 'sessionSearch' ? service : undefined),
    // The watcher effect is skipped: the route loads its own first snapshot.
    effect(run, label) { if (label.endsWith('route')) run() },
    webServer: { register(route) { routes.set(route.path, route); return () => {} } },
  }, { workspaces: ['/w/muse'], metadataDir: '/nonexistent', bridgeLogPath: '/nonexistent/shim.log', statusUrl: 'http://127.0.0.1:1/' })
  return routes.get('/api/acp-watch/search')
}

test('the search route requires auth, validates input, and maps failures', async () => {
  const request = q => new Request('http://localhost/api/acp-watch/search?q=' + q)
  const route = searchRoute(undefined)
  assert.equal(route.auth, 'required')
  assert.equal((await route.resource(request(''))).status, 400)
  const missing = await route.resource(request('hello'))
  assert.equal(missing.status, 200)
  assert.equal((await missing.json()).available, false)

  const broken = await searchRoute(fakeService([])).resource(request('hello'))
  assert.equal(broken.status, 500)
  assert.equal((await broken.json()).error.code, 'acp-watch/search-failed')
})

test('the search route returns hits from watched sessions only', async () => {
  const stored = [['a', '/w/muse'], ['private', '/w/elsewhere']]
    .map(([id, cwd]) => ({ header: { id, cwd, createdAt: 1 }, revision: '1' }))
  const service = fakeService([
    { type: 'matches', items: [hit('a'), hit('private')] },
    { type: 'done', hasMore: false, complete: true },
  ])
  const response = await searchRoute(service, { stored }).resource(new Request('http://localhost/api/acp-watch/search?q=needle'))
  assert.equal(response.status, 200)
  const body = await response.json()
  assert.deepEqual(body.items.map(item => item.id), ['a'])
  assert.equal(body.indexing, false)
  assert.deepEqual(service.calls[0].query.includeSessionIds, ['a'])
})

test('a search the client cancelled is not logged as a failure', async () => {
  const run = async signal => {
    const warnings = []
    const url = 'http://localhost/api/acp-watch/search?q=needle'
    await searchRoute(fakeService([]), { warnings }).resource(new Request(url, { signal }))
    return warnings.filter(message => message.includes('transcript search failed')).length
  }
  assert.equal(await run(AbortSignal.abort()), 0)
  assert.equal(await run(new AbortController().signal), 1)
})
