import test from 'node:test'
import assert from 'node:assert/strict'
import { mountPanel, text } from './support/panel.js'

const session = (id, title, origin = 'bridge') => ({
  id, title, origin, cwd: '/w/muse', workspace: 'muse', state: 'finished', startedAt: 1, lastActivityAt: 1,
})
const snapshot = {
  sessions: [session('aaa', 'Alpha'), session('bbb', 'Beta', 'other')],
  workspaces: [{ path: '/w/muse', label: 'muse', count: 2 }],
  watching: [],
  summary: { origins: {} },
  health: {},
}
const hit = (id, extra = {}) => ({
  id, field: 'response', snippet: 'a needle here', highlights: [{ start: 2, end: 8 }], ...extra,
})
const found = (items, extra = {}) => ({
  body: { available: true, items, hasMore: false, complete: true, indexing: false, ...extra },
})

const settle = async () => {
  for (let i = 0; i < 5; i += 1) await new Promise(resolve => setImmediate(resolve))
}

async function setup(t) {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] })
  const searches = []
  const panel = await mountPanel((url, options) => {
    if (!url.includes('/search?')) return Promise.resolve(Response.json(snapshot))
    return new Promise((resolve, reject) => {
      searches.push({
        q: new URL(url, 'http://host').searchParams.get('q'),
        signal: options.signal,
        async reply({ body = {}, status = 200 }) {
          resolve(Response.json(body, { status }))
          await settle()
        },
        async fail() {
          reject(new Error('offline'))
          await settle()
        },
      })
    })
  })
  t.after(() => panel.unmount())
  await settle()
  const advance = async ms => {
    t.mock.timers.tick(ms)
    await settle()
  }
  return {
    ...panel,
    searches,
    advance,
    titles: () => panel.all('aw-row-title').map(text),
    note: () => text(panel.all('aw-filter-note')[0]),
    async search(value) {
      panel.type(value)
      await advance(250)
      return searches.at(-1)
    },
  }
}

test('typing sends one search after a pause, and one character sends none', async t => {
  const p = await setup(t)
  assert.deepEqual(p.titles(), ['Alpha', 'Beta'])
  await p.search('n')
  assert.equal(p.searches.length, 0)

  p.type('ne')
  await p.advance(249)
  p.type('needle')
  await p.advance(249)
  assert.equal(p.searches.length, 0)
  await p.advance(1)
  assert.deepEqual(p.searches.map(search => search.q), ['needle'])
})

test('a transcript hit shows its row with a highlighted excerpt', async t => {
  const p = await setup(t)
  const search = await p.search('needle')
  assert.match(p.note(), /Searching transcripts/)
  await search.reply(found([hit('bbb')], { hasMore: true }))
  assert.deepEqual(p.titles(), ['Beta'])
  const [snippet] = p.all('aw-row-snippet')
  assert.equal(text(snippet), 'a needle here')
  assert.deepEqual(snippet.children.filter(node => node.type === 'mark').map(text), ['needle'])
  assert.match(p.note(), /best transcript matches/)
})

test('a title hit has no excerpt, and hits still obey the other filters', async t => {
  const p = await setup(t)
  await (await p.search('needle')).reply(found([hit('aaa', { field: 'title' }), hit('bbb')]))
  assert.deepEqual(p.titles(), ['Alpha', 'Beta'])
  assert.equal(p.all('aw-row-snippet').length, 1)

  const origin = p.all('aw-select')[1]
  origin.props.onChange({ target: { value: 'bridge' } })
  assert.deepEqual(p.titles(), ['Alpha'])
})

test('hits stay while the next search loads, and an overtaken reply is ignored', async t => {
  const p = await setup(t)
  await (await p.search('needle')).reply(found([hit('bbb')]))
  const slow = await p.search('needles')
  assert.deepEqual(p.titles(), ['Beta'])

  const latest = await p.search('needless')
  assert.equal(slow.signal.aborted, true)
  await latest.reply(found([hit('aaa')]))
  await slow.reply(found([hit('bbb')]))
  assert.deepEqual(p.titles(), ['Alpha'])
})

test('the empty state waits for the search to finish', async t => {
  const p = await setup(t)
  const search = await p.search('nothing')
  assert.deepEqual(p.titles(), [])
  assert.equal(p.all('aw-empty').length, 0)
  await search.reply(found([]))
  assert.equal(p.all('aw-empty').length, 1)
})

test('clearing the box cancels the search and restores the full list', async t => {
  const p = await setup(t)
  await (await p.search('needle')).reply(found([hit('bbb')]))
  const pending = await p.search('needles')
  p.type('')
  assert.equal(pending.signal.aborted, true)
  assert.deepEqual(p.titles(), ['Alpha', 'Beta'])
  assert.equal(p.all('aw-row-snippet').length, 0)
})

test('an incomplete index is searched again until it is ready', async t => {
  const p = await setup(t)
  await (await p.search('needle')).reply(found([hit('aaa')], { complete: false, indexing: true }))
  assert.match(p.note(), /still building/)
  await p.advance(2000)
  assert.equal(p.searches.length, 2)
  await p.searches[1].reply(found([hit('aaa'), hit('bbb')]))
  assert.deepEqual(p.titles(), ['Alpha', 'Beta'])
  assert.doesNotMatch(p.note(), /still building/)
  await p.advance(10000)
  assert.equal(p.searches.length, 2)
})

test('retries are limited while the index keeps building', async t => {
  const p = await setup(t)
  await p.search('needle')
  for (let i = 0; i < 30 && p.searches[i]; i += 1) {
    await p.searches[i].reply(found([], { complete: false, indexing: true }))
    await p.advance(2000)
  }
  assert.equal(p.searches.length, 16)
})

test('a failed retry keeps the hits and stops retrying', async t => {
  const p = await setup(t)
  await (await p.search('needle')).reply(found([hit('bbb')], { complete: false, indexing: true }))
  await p.advance(2000)
  await p.searches[1].fail()
  assert.deepEqual(p.titles(), ['Beta'])
  assert.doesNotMatch(p.note(), /still building|failed/)
  await p.advance(10000)
  assert.equal(p.searches.length, 2)
})

test('a failed search is reported and keeps local matches', async t => {
  const p = await setup(t)
  await (await p.search('alpha')).reply({ status: 500 })
  assert.deepEqual(p.titles(), ['Alpha'])
  assert.match(p.note(), /Transcript search failed/)
})

test('a host without the search route falls back without an error', async t => {
  const p = await setup(t)
  await (await p.search('alpha')).reply({ status: 404 })
  assert.deepEqual(p.titles(), ['Alpha'])
  assert.doesNotMatch(p.note(), /failed|Searching/)
})

test('closing the panel cancels a running search', async t => {
  const p = await setup(t)
  const search = await p.search('needle')
  p.unmount()
  assert.equal(search.signal.aborted, true)
})
