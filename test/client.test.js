import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

test('client module registers both slots, a locale namespace, and matching dictionaries', async () => {
  let captured
  let dictionaries
  const registered = []
  const effects = []
  const previousWindow = globalThis.window
  const previousDocument = globalThis.document
  const previousFetch = globalThis.fetch
  globalThis.window = { __ModuleLoader__: { load(definition) { captured = definition } } }
  globalThis.document = { hidden: false, addEventListener() {}, removeEventListener() {} }
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({ sessions: [], workspaces: [], watching: [], summary: {}, health: {} }),
  })
  try {
    const code = await readFile(new URL('../client.js', import.meta.url), 'utf8')
    new Function('window', code)(globalThis.window)
    assert.equal(captured.id, 'dsh-acp-watch')

    const fakeReact = {
      createElement() {},
      useSyncExternalStore() {},
      useEffect() {},
      useRef() {},
      useState() {},
    }
    const plugin = captured.factory(() => fakeReact)
    assert.deepEqual(plugin.inject, ['slots', 'locale', 'layout'])

    const ctx = {
      effect(fn) { effects.push(fn()) },
      locale: {
        register(namespace, value) { dictionaries = value; return () => {} },
        bind() { return key => key },
        getLocale() { return { active: 'en' } },
      },
      layout: { selectPanel() {} },
      slots: {
        inject(name, callback) { callback() },
        register(options, component) { registered.push({ options, component }); return () => {} },
      },
    }
    plugin.apply(ctx)
    assert.equal(registered.length, 2)
    assert.equal(registered[0].options.name, 'sidebar.footer.action')
    assert.equal(registered[0].options.id, 'acp-watch')
    assert.equal(registered[1].options.name, 'main')
    assert.equal(registered[1].options.key, 'acp-watch')

    assert.ok(dictionaries.en)
    assert.ok(dictionaries.zh)
    assert.deepEqual(Object.keys(dictionaries.en).sort(), Object.keys(dictionaries.zh).sort())

    const used = [...code.matchAll(/\bt\('([A-Za-z0-9_.]+)'/g)]
      .map(match => match[1])
      .filter(key => !key.endsWith('.'))
    for (const key of ['status.running', 'status.idle', 'status.finished', 'status.unknown']) used.push(key)
    for (const key of used) assert.ok(Object.hasOwn(dictionaries.en, key), 'missing English key: ' + key)
    for (const key of ['status.running', 'status.idle', 'status.finished', 'status.unknown']) {
      assert.ok(Object.hasOwn(dictionaries.zh, key))
    }
  } finally {
    for (const dispose of effects) if (typeof dispose === 'function') dispose()
    globalThis.window = previousWindow
    globalThis.document = previousDocument
    globalThis.fetch = previousFetch
  }
})
