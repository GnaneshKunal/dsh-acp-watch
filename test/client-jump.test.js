import test from 'node:test'
import assert from 'node:assert/strict'
import { mountPanel, text } from './support/panel.js'

const TOTAL = 300
const entry = index => ({ id: index + ':' + index, seq: index, time: 1, kind: index === 100 ? 'tool-call' : 'assistant', text: 'entry ' + index })
const settle = async () => {
  for (let i = 0; i < 5; i += 1) await new Promise(resolve => setImmediate(resolve))
}

/** Open the panel, search, and click the result. `answer` can change the transcript reply. */
async function openHit(t, hit, answer = page => page) {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] })
  const requests = []
  const state = { failing: false }
  const session = { id: 'aaa', title: 'Alpha', origin: 'bridge', cwd: '/w', workspace: 'w', state: 'running', live: true, startedAt: 1, lastActivityAt: 1 }
  const panel = await mountPanel(async url => {
    const { pathname, searchParams: params } = new URL(url, 'http://host')
    if (pathname.endsWith('/search')) {
      return Response.json({ available: true, items: [{ id: 'aaa', ...hit }], hasMore: false, complete: true, indexing: false })
    }
    if (pathname.endsWith('/snapshot')) {
      return Response.json({ sessions: [{ ...session }], workspaces: [{ path: '/w', label: 'w', count: 1 }], summary: {}, health: {} })
    }
    requests.push(Object.fromEntries(params))
    if (state.failing) return Response.json({}, { status: 422 })
    const at = params.get('at')
    const end = at === null ? Math.min(TOTAL, Number(params.get('before') ?? TOTAL)) : Math.min(TOTAL, Math.max(0, Number(at) - 20) + 80)
    const start = Math.max(0, end - 80)
    return Response.json(answer({
      session,
      entries: Array.from({ length: end - start }, (_, index) => entry(start + index)),
      total: TOTAL, totalEvents: TOTAL, start, end, hasEarlier: start > 0, nextBefore: start || null,
      readAt: requests.length,
      targetId: at === null ? null : entry(Number(at)).id,
    }))
  })
  t.after(() => panel.unmount())
  state.failing = Boolean(hit.failing)
  const advance = async ms => {
    t.mock.timers.tick(ms)
    await settle()
  }
  await settle()
  panel.type('entry')
  await advance(250)
  panel.all('aw-row')[0].props.onClick()
  await settle()
  const button = label => panel.all('aw-btn').find(node => text(node) === label)
  return {
    ...panel,
    requests,
    session,
    state,
    advance,
    button,
    async click(label) {
      button(label).props.onClick()
      await settle()
    },
    shown: () => panel.all('aw-entry').map(node => Number(/entry (\d+)/.exec(text(node))[1])),
    marks: () => panel.all('aw-entry--target').flatMap(node => {
      const walk = child => (typeof child === 'string' ? [] : child.type === 'mark' ? [text(child)] : child.children.flatMap(walk))
      return walk(node)
    }),
  }
}

const response = { field: 'response', seq: 50, snippet: '…entry 50', highlights: [{ start: 1, end: 6 }] }

test('a search result opens at its message, marks the match, and scrolls once', async t => {
  const p = await openHit(t, response)
  assert.deepEqual(p.requests, [{ id: 'aaa', limit: '80', at: '50', field: 'response' }])
  assert.equal(text(p.all('aw-entry--target')[0]).includes('entry 50'), true)
  assert.deepEqual(p.marks(), ['entry'])
  assert.deepEqual(p.scrolls.map(node => [node.type, text(node)]), [['mark', 'entry']])

  await p.click('Load earlier')
  assert.equal(p.shown()[0], 0)
  assert.equal(p.scrolls.length, 1)
})

test('automatic refresh waits at a match and resumes at the end', async t => {
  const p = await openHit(t, response)
  await p.advance(9000)
  assert.equal(p.requests.length, 1)
  p.session.lastActivityAt = 2
  await p.advance(1500)
  assert.equal(p.requests.length, 1)

  for (const end of [190, 270, 300]) {
    await p.click('Load later')
    assert.equal(p.shown().at(-1), end - 1)
  }
  assert.deepEqual(p.shown(), Array.from({ length: 270 }, (_, index) => index + 30))
  assert.equal(p.button('Load later'), undefined)

  const before = p.requests.length
  await p.advance(3000)
  assert.equal(p.requests.length, before + 1)
  assert.equal(p.shown().length, 270)
  assert.equal(p.all('aw-entry--target').length, 1)
  assert.equal(p.scrolls.length, 1)
})

test('jump to latest leaves the match and scrolls to the end', async t => {
  const p = await openHit(t, response)
  await p.click('Jump to latest')
  assert.equal(p.shown()[0], 220)
  assert.equal(p.all('aw-entry--target').length, 0)
  assert.equal(p.button('Load later'), undefined)
  assert.ok(p.button('Refresh'))
  assert.equal(p.scrolls.length, 2)
  await p.click('Refresh')
  assert.equal(p.scrolls.length, 2)
})

test('a match inside a collapsed entry opens it, without the tool name', async t => {
  const p = await openHit(t, { field: 'tool-call', seq: 100, snippet: 'Bash entry 100', highlights: [{ start: 5, end: 10 }] })
  const [target] = p.all('aw-entry--target')
  assert.equal(target.type, 'details')
  assert.equal(target.props.open, true)
  assert.deepEqual(p.marks(), ['entry'])
})

test('the mark lands on the matching occurrence across line breaks', async t => {
  const p = await openHit(
    t,
    { field: 'response', seq: 50, snippet: '…the (second) word here', highlights: [{ start: 14, end: 18 }] },
    page => ({ ...page, entries: page.entries.map(item => (item.seq === 50 ? { ...item, text: 'entry 50 word\nthe\n(second)  word here' } : item)) }),
  )
  assert.deepEqual(p.marks(), ['word'])
  assert.equal(text(p.all('aw-text').find(node => text(node).includes('second')).children[0]), 'entry 50 word\n')
})

test('a match that cannot be located still scrolls to its entry', async t => {
  const p = await openHit(t, { ...response, snippet: 'elsewhere', highlights: [{ start: 0, end: 9 }] })
  assert.deepEqual(p.marks(), [])
  assert.equal(p.scrolls[0], p.all('aw-entry--target')[0])
})

test('a title match, or a host without positions, opens the latest entries', async t => {
  await t.test('title', async t => {
    const p = await openHit(t, { ...response, field: 'title' })
    assert.deepEqual(p.requests, [{ id: 'aaa', limit: '80' }])
  })
  await t.test('older host', async t => {
    const p = await openHit(t, { ...response, seq: undefined })
    assert.deepEqual(p.requests, [{ id: 'aaa', limit: '80' }])
    assert.equal(p.shown().at(-1), 299)
    assert.equal(p.scrolls.length, 0)
  })
})

const withText = (index, value) => page => ({
  ...page,
  entries: page.entries.map(item => (item.seq === index ? { ...item, text: value } : item)),
})

test('a match in a later text block of the message targets that block', async t => {
  const p = await openHit(
    t,
    { field: 'response', seq: 50, snippet: 'entry 50 has a needle', highlights: [{ start: 15, end: 21 }] },
    page => ({ ...page, entries: page.entries.map(item => (item.seq === 51 ? { ...item, seq: 50, text: 'entry 51 has a needle' } : item)) }),
  )
  assert.equal(p.all('aw-entry--target').length, 1)
  assert.match(text(p.all('aw-entry--target')[0]), /entry 51/)
  assert.deepEqual(p.marks(), ['needle'])
})

test('highlights found in the entry are marked when an earlier one is only in the tool name', async t => {
  const p = await openHit(
    t,
    { field: 'tool-call', seq: 100, snippet: 'Bash {"command":"bash -c ls"}', highlights: [{ start: 0, end: 4 }, { start: 17, end: 21 }] },
    withText(100, 'entry 100 {"command":"bash -c ls"}'),
  )
  assert.deepEqual(p.marks(), ['bash'])
})

test('decomposed accents in the log still match', async t => {
  const p = await openHit(
    t,
    { field: 'response', seq: 50, snippet: 'caf\u00e9', highlights: [{ start: 0, end: 4 }] },
    withText(50, 'entry 50 cafe\u0301'),
  )
  assert.deepEqual(p.marks(), ['caf\u00e9'])
})

test('retrying a failed open still goes to the match', async t => {
  const p = await openHit(t, { ...response, failing: true })
  p.state.failing = false
  await p.click('Retry transcript')
  assert.equal(p.requests.at(-1).at, '50')
  assert.equal(p.all('aw-entry--target').length, 1)
})
