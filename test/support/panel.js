import { readFile } from 'node:fs/promises'

/**
 * A small stand-in for React: enough to run the panel's real components and
 * hooks without adding dependencies. It keeps React's order: render, clean up
 * changed effects, run new effects, then render again if state changed.
 */
function createRenderer() {
  const Fragment = Symbol('Fragment')
  let instances = new Map()
  let hooks = null
  let cursor = 0
  let pendingEffects = []
  let visited = new Set()
  let root = null
  let tree = null
  let busy = false
  let dirty = false
  const scrolls = []

  const changed = (before, after) => !before || !after || after.some((value, index) => !Object.is(value, before[index]))
  const slot = create => {
    const index = cursor++
    if (!(index in hooks)) hooks[index] = create()
    return hooks[index]
  }

  const React = {
    Fragment,
    createElement: (type, props, ...children) => ({ type, props: { ...props }, children: children.flat(Infinity) }),
    useState(initial) {
      const cell = slot(() => {
        const created = { value: initial }
        created.set = next => {
          const value = typeof next === 'function' ? next(created.value) : next
          if (Object.is(value, created.value)) return
          created.value = value
          update()
        }
        return created
      })
      return [cell.value, cell.set]
    },
    useRef: initial => slot(() => ({ current: initial })),
    useEffect(run, deps) {
      const cell = slot(() => ({}))
      if (changed(cell.deps, deps)) pendingEffects.push({ cell, run })
      cell.deps = deps
    },
    useSyncExternalStore(subscribe, getSnapshot) {
      React.useEffect(() => subscribe(update), [subscribe])
      return getSnapshot()
    },
  }

  function expand(node, path) {
    if (node === null || node === undefined || typeof node === 'boolean') return []
    if (typeof node !== 'object') return [String(node)]
    const at = path + '/' + (node.props.key ?? '')
    if (typeof node.type === 'function') {
      const id = at + node.type.name
      visited.add(id)
      if (!instances.has(id)) instances.set(id, [])
      hooks = instances.get(id)
      cursor = 0
      return expand(node.type({ ...node.props, children: node.children }), id)
    }
    const children = node.children.flatMap((child, index) => expand(child, at + index))
    return node.type === Fragment ? children : [{ type: node.type, props: node.props, children }]
  }

  // Refs get just enough of an element to record where the panel scrolled.
  function attachRefs(node) {
    if (typeof node === 'string') return
    if (node.props.ref) {
      const element = found => ({ scrollIntoView: () => scrolls.push(found), querySelector: tag => {
        const child = find(found, tag)
        return child ? element(child) : null
      } })
      node.props.ref.current = element(node)
    }
    node.children.forEach(attachRefs)
  }

  function find(node, tag) {
    if (typeof node === 'string') return undefined
    if (node.type === tag) return node
    for (const child of node.children) {
      const found = find(child, tag)
      if (found) return found
    }
    return undefined
  }

  function update() {
    dirty = true
    if (busy || !root) return
    busy = true
    for (let passes = 0; dirty; passes += 1) {
      if (passes > 50) throw new Error('too many renders')
      dirty = false
      visited = new Set()
      pendingEffects = []
      tree = { type: 'root', props: {}, children: expand(root, '') }
      for (const [id, cells] of instances) {
        if (visited.has(id)) continue
        for (const cell of cells) cell.cleanup?.()
        instances.delete(id)
      }
      attachRefs(tree)
      for (const { cell } of pendingEffects) cell.cleanup?.()
      for (const { cell, run } of pendingEffects) cell.cleanup = run()
    }
    busy = false
  }

  return {
    React,
    render(element) { root = element; update() },
    unmount() {
      root = null
      for (const cells of instances.values()) for (const cell of cells) cell.cleanup?.()
      instances = new Map()
    },
    tree: () => tree,
    scrolls,
  }
}

export function text(node) {
  return typeof node === 'string' ? node : node.children.map(text).join('')
}

/** Mount the real panel from client.js. `fetchImpl(url, options)` answers every request. */
export async function mountPanel(fetchImpl) {
  const previous = { window: globalThis.window, document: globalThis.document, fetch: globalThis.fetch }
  const renderer = createRenderer()
  const disposers = []
  let definition
  let dictionary
  let main
  globalThis.window = { __ModuleLoader__: { load(value) { definition = value } } }
  globalThis.document = { hidden: false, addEventListener() {}, removeEventListener() {} }
  globalThis.fetch = fetchImpl

  const code = await readFile(new URL('../../client.js', import.meta.url), 'utf8')
  new Function('window', code)(globalThis.window)
  const t = (key, values = {}) => dictionary[key].replace(/\{(\w+)\}/g, (_, name) => values[name])
  definition.factory(() => renderer.React).apply({
    effect(run) { disposers.push(run()) },
    locale: {
      register(_, dictionaries) { dictionary = dictionaries.en; return () => {} },
      bind: () => t,
      getLocale: () => ({ active: 'en' }),
    },
    layout: { selectPanel() {} },
    slots: {
      inject(_, callback) { callback() },
      register(options, component) { if (options.name === 'main') main = { options, component } },
    },
  })
  renderer.render(renderer.React.createElement(main.component, { t, ...main.options.inject() }))

  const all = (className, node = renderer.tree()) => {
    if (typeof node === 'string') return []
    const own = String(node.props.className ?? '').split(' ').includes(className) ? [node] : []
    return [...own, ...node.children.flatMap(child => all(className, child))]
  }
  return {
    all,
    scrolls: renderer.scrolls,
    type(value) { all('aw-search')[0].props.onChange({ target: { value } }) },
    unmount() {
      renderer.unmount()
      for (const dispose of disposers) dispose?.()
      Object.assign(globalThis, previous)
    },
  }
}
