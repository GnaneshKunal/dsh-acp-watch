import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { MetadataReader } from '../lib/metadata.js'

function metadata(title, extra = {}) {
  return JSON.stringify({
    version: 7,
    record: {
      identity: { cwd: '/work/muse', createdAt: 1 },
      rows: {
        title: { val: title },
        titleSnapshot: { val: { title, updatedAt: 1234 } },
        turnBoundary: { val: { openTurnStartSeq: extra.open ? 9 : null } },
      },
    },
  })
}

test('reads title and turn state and caches on size and mtime', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'acp-watch-meta-'))
  const path = join(dir, 'session-abc.json')
  await writeFile(path, metadata('A title', { open: true }))
  let reads = 0
  const reader = new MetadataReader({
    dir,
    fs: {
      stat: (...args) => stat(...args),
      readFile: (...args) => {
        reads += 1
        return readFile(...args)
      },
    },
  })
  const first = await reader.read('abc')
  assert.equal(first.ok, true)
  assert.equal(first.title, 'A title')
  assert.equal(first.turnOpen, true)
  assert.equal(first.titleUpdatedAt, 1234)
  const second = await reader.read('abc')
  assert.equal(second.title, 'A title')
  assert.equal(reads, 1)
})

test('reads direct title row when titleSnapshot is absent', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'acp-watch-meta-'))
  const path = join(dir, 'plain.json')
  await writeFile(path, JSON.stringify({ record: { rows: { title: { val: 'Only this' } } } }))
  const reader = new MetadataReader({ dir })
  assert.equal((await reader.read('plain')).title, 'Only this')
})

test('unreadable metadata is skipped safely and reported once', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'acp-watch-meta-'))
  const path = join(dir, 'bad.json')
  await writeFile(path, '{not json')
  const warnings = []
  const reader = new MetadataReader({ dir, onError: (id, error) => warnings.push([id, error.message]) })
  const first = await reader.read('bad')
  const second = await reader.read('bad')
  assert.equal(first.ok, false)
  assert.equal(first.invalid, true)
  assert.equal(second.invalid, true)
  assert.equal(warnings.length, 1)
  assert.equal(warnings[0][0], 'bad')
})

test('missing metadata is not an error', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'acp-watch-meta-'))
  const reader = new MetadataReader({ dir, onError: () => assert.fail('must not report a missing file') })
  assert.deepEqual(await reader.read('nope'), { ok: false, missing: true })
})
