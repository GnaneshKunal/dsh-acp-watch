import test from 'node:test'
import assert from 'node:assert/strict'
import { buildTranscriptPage, transcriptEntries } from '../lib/transcript.js'

const events = [
  { type: 'turn/start', seq: 0, time: 1, data: {} },
  {
    type: 'user/message',
    seq: 1,
    time: 2,
    data: { role: 'user', source: { kind: 'user' }, content: [{ type: 'text', text: 'Hello there' }, { type: 'image' }] },
  },
  {
    type: 'assistant/message',
    seq: 2,
    time: 3,
    data: { message: { content: [{ type: 'reasoning', text: 'Think' }, { type: 'text', text: 'Hi back' }] } },
  },
  { type: 'tool/call', seq: 3, time: 4, data: { name: 'Bash', callId: 'c1', arguments: '{"cmd":"ls"}' } },
  {
    type: 'tool/result',
    seq: 4,
    time: 5,
    data: { message: { content: [{ type: 'text', text: 'ok' }], isError: false, toolCallId: 'c1' } },
  },
  { type: 'assistant/attempt', seq: 5, time: 6, data: { stream: [] } },
  { type: 'system/message', seq: 6, time: 7, data: { message: { content: [{ type: 'text', text: 'system' }] } } },
]

test('transcript entries keep messages, reasoning, and tools in event order', () => {
  const entries = transcriptEntries(events)
  assert.deepEqual(entries.map(entry => entry.kind), [
    'user',
    'attachment',
    'reasoning',
    'assistant',
    'tool-call',
    'tool-result',
  ])
  assert.equal(entries[0].text, 'Hello there')
  assert.equal(entries[2].text, 'Think')
  assert.equal(entries[3].text, 'Hi back')
  assert.equal(entries[4].name, 'Bash')
  assert.equal(entries[4].text, '{"cmd":"ls"}')
  assert.equal(entries[5].text, 'ok')
  assert.equal(entries[5].isError, false)
  assert.equal(entries[5].name, 'Bash')
})

test('transcript paging returns a bounded window and earlier cursor', () => {
  const all = transcriptEntries(events)
  const latest = buildTranscriptPage(events, { limit: 2 })
  assert.equal(latest.entries.length, 2)
  assert.equal(latest.total, all.length)
  assert.equal(latest.hasEarlier, true)
  assert.equal(latest.nextBefore, all.length - 2)
  assert.deepEqual(latest.entries.map(entry => entry.text), all.slice(-2).map(entry => entry.text))

  const earlier = buildTranscriptPage(events, { limit: 2, before: latest.nextBefore })
  assert.deepEqual(earlier.entries.map(entry => entry.text), all.slice(2, 4).map(entry => entry.text))
  assert.equal(earlier.entries[0].text, 'Think')
  assert.equal(earlier.end, all.length - 2)
})

test('long content is clipped explicitly and malformed events are ignored', () => {
  const clipped = transcriptEntries([
    { type: 'user/message', seq: 1, time: 1, data: { content: [{ type: 'text', text: 'abcdefghij' }] } },
  ], { maxText: 5 })
  assert.equal(clipped.length, 1)
  assert.equal(clipped[0].text, 'abcde…')
  assert.equal(clipped[0].truncated, true)
  assert.deepEqual(transcriptEntries([null, {}, { type: 'user/message', data: {} }]), [])
})

test('injected user-role messages are labelled as context, not as the user', () => {
  const entries = transcriptEntries([
    { type: 'user/message', seq: 1, time: 1, data: { source: { kind: 'runtime-context' }, content: [{ type: 'text', text: 'cwd: /x' }] } },
    { type: 'user/message', seq: 2, time: 2, data: { source: { kind: 'user' }, content: [{ type: 'text', text: 'hi' }] } },
  ])
  assert.deepEqual(entries.map(entry => [entry.kind, entry.name]), [['context', 'runtime-context'], ['user', undefined]])
})

test('a page around a search match holds the matching entry', () => {
  const log = Array.from({ length: 100 }, (_, index) => ({
    type: 'assistant/message',
    seq: index * 2,
    time: 1,
    data: { message: { content: [{ type: 'reasoning', text: 'r' + index }, { type: 'text', text: 'a' + index }] } },
  }))
  const target = page => page.entries.find(entry => entry.id === page.targetId)
  const middle = buildTranscriptPage(log, { limit: 20, at: 100, field: 'response' })
  assert.deepEqual([target(middle).kind, target(middle).text], ['assistant', 'a50'])
  assert.deepEqual([middle.start, middle.end, middle.total], [96, 116, 200])
  assert.equal(target(buildTranscriptPage(log, { limit: 20, at: 100, field: 'thinking' })).text, 'r50')

  const first = buildTranscriptPage(log, { limit: 20, at: 0, field: 'response' })
  assert.deepEqual([first.start, first.end, target(first).text], [0, 20, 'a0'])
  const last = buildTranscriptPage(log, { limit: 20, at: 198, field: 'response' })
  assert.deepEqual([last.start, last.end, target(last).text], [180, 200, 'a99'])

  const missing = buildTranscriptPage(log, { limit: 20, at: 101, field: 'response' })
  assert.deepEqual([missing.targetId, missing.end], [null, 200])
})
