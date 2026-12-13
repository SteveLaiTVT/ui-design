import assert from 'node:assert/strict'
import { runInNewContext } from 'node:vm'
import { readFile } from 'node:fs/promises'
import { unzipSync } from 'fflate'
import { getBrowser } from './browser-utils.mjs'

const files = unzipSync(
  await readFile(process.env.LUMA_DESIGN_FILE ?? 'public/downloads/luma-design-kit.zip'),
)
const read = (file) => Buffer.from(files[file]).toString('utf8')
const ids = JSON.parse(read('variants.json'))
const manifest = JSON.parse(read('Figma/manifest.json'))
assert.equal(ids.length, 42)
assert.deepEqual(manifest.networkAccess.allowedDomains, ['none'])
assert.equal(new Set(ids.map((c) => c.name)).size, 42)
for (const c of ids) {
  assert(c.variants.length > 1)
  assert.equal(new Set(c.variants.map((v) => JSON.stringify(v))).size, c.variants.length)
  assert.equal(new Set(c.variants.map((v) => Object.keys(v).join(','))).size, 1)
}

async function plugin(limited = false) {
  const nodes = []
  const sets = [],
    collections = [],
    styles = [],
    inputs = []
  const make = (type) => {
    const n = {
      type,
      width: 100,
      height: 100,
      x: 0,
      y: 0,
      children: [],
      fills: [],
      strokes: [],
      resizeWithoutConstraints(w, h) {
        assert(w > 0 && h > 0)
        this.width = w
        this.height = h
      },
      rescale(factor) {
        assert(factor > 0)
        this.width *= factor
        this.height *= factor
      },
      appendChild(child) {
        if (child.parent) child.parent.children = child.parent.children.filter((c) => c !== child)
        child.parent = this
        this.children.push(child)
      },
    }
    nodes.push(n)
    return n
  }
  const page = make('PAGE')
  let changes = 0
  const api = {
    async listAvailableFontsAsync() {
      return ['Inter', 'PingFang SC'].flatMap((family) =>
        ['Regular', 'Medium', 'Bold'].map((style) => ({ fontName: { family, style } })),
      )
    },
    async loadFontAsync(f) {
      assert(f.family && f.style)
    },
    base64Decode(str) {
      return Buffer.from(str, 'base64')
    },
    createImage(bytes) {
      assert.equal(bytes[0], 0xff)
      return { hash: bytes.length + '' }
    },
    createPage() {
      changes++
      return page
    },
    async setCurrentPageAsync(p) {
      assert.equal(p, page)
    },
    createTextStyle() {
      const style = {}
      styles.push(style)
      return style
    },
    variables: {
      createVariableCollection(name) {
        const c = {
          name,
          vars: [],
          defaultModeId: 'a',
          renameMode() {},
          addMode() {
            if (limited) throw Error('No more modes')
            return 'b'
          },
        }
        collections.push(c)
        return c
      },
      createVariable(name, c, type) {
        const variable = {
          name,
          type,
          setValueForMode(key, v) {
            if (type === 'FLOAT') assert(Number.isFinite(v))
            this[key] = v
          },
        }
        c.vars.push(variable)
        return variable
      },
      setBoundVariableForPaint(p, field, v) {
        assert(v.a)
        return { ...p, variable: v.name }
      },
    },
    createNodeFromSvg(str) {
      assert(str.startsWith('<svg'))
      assert(!str.includes('NaN'))
      inputs.push(str)
      const n = make('SVG')
      n.width = Number(str.match(/width="([\d.]+)"/)?.[1] || 24)
      n.height = Number(str.match(/height="([\d.]+)"/)?.[1] || 24)
      return n
    },
    createFrame: () => make('FRAME'),
    createComponent: () => make('COMPONENT'),
    createText: () => make('TEXT'),
    combineAsVariants(children, board) {
      const set = make('COMPONENT_SET')
      sets.push(set)
      board.appendChild(set)
      for (const c of children) set.appendChild(c)
      return set
    },
    viewport: {
      scrollAndZoomIntoView(items) {
        assert.equal(items.length, 1)
        assert.equal(items[0].parent, page)
      },
    },
  }
  const message = await new Promise((resolve, reject) => {
    const abort = setTimeout(() => reject(new Error('Plugin stalled')), 12000)
    api.closePlugin = (s) => {
      clearTimeout(abort)
      resolve(s)
    }
    runInNewContext(read('Figma/' + manifest.main), { figma: api, setTimeout }, { timeout: 5000 })
  })
  assert.match(message, /已创建 42 组组件，320 个变体/)
  if (limited) assert.match(message, /仅浅色变量/)
  else assert(!message.includes('固定值'))
  assert.equal(changes, 1)
  assert.equal(page.children.length, 44)
  const templates = page.children.find((c) => c.name.includes('移动端模板'))
  assert.equal(templates.children.filter((c) => c.width === 375 && c.height === 812).length, 3)
  assert.equal(sets.length, 42)
  assert.equal(styles.length, 7)
  assert(collections[0].vars.length >= 27)
  assert(
    collections[1].vars.some(
      (v) => v.name === 'radius/lg' && v.a === JSON.parse(read('tokens.json')).radius.lg,
    ),
  )
  assert(collections[0].vars.every((v) => v.a && (limited || v.b)))
  assert(inputs.length > 320)
  for (const node of nodes) {
    assert([node.x, node.y, node.width, node.height].every(Number.isFinite))
    for (const fill of node.fills)
      if (fill.type === 'SOLID') assert(Object.values(fill.color).every((v) => v >= 0 && v <= 1))
  }
  for (const [i, set] of sets.entries()) {
    const c = ids[i]
    assert(set.name.endsWith(c.name))
    assert.equal(set.children.length, c.variants.length)
    for (const [j, component] of set.children.entries()) {
      assert.equal(component.type, 'COMPONENT')
      assert(component.x >= 0 && component.y >= 0, c.name)
      assert(component.x + component.width <= set.width + 0.1, c.name)
      assert(component.y + component.height <= set.height + 0.1, c.name)
      assert.equal(
        component.name,
        Object.entries(c.variants[j])
          .map((pair) => pair.join('='))
          .join(', '),
      )
      if (c.name === 'Button') {
        assert.equal(component.layoutMode, 'HORIZONTAL')
        assert(component.fills.every((f) => f.type !== 'IMAGE'))
      }
    }
  }
  assert.equal(nodes.filter((n) => n.type === 'COMPONENT').length, 320)
  console.log('Simulated host', message, '·', nodes.length, 'nodes')
}
await plugin()
await plugin(true)
const browser = await getBrowser()
try {
  const p = await browser.newPage({ viewport: { width: 1400, height: 800 } })
  const path = 'http://127.0.0.1:4767/'
  await p.route(path + '**', (r) => {
    const key = r.request().url().slice(path.length)
    return files[key]
      ? r.fulfill({
          body: Buffer.from(files[key]),
          contentType: key.endsWith('.svg') ? 'image/svg+xml' : 'text/html;charset=utf-8',
        })
      : r.fulfill({ status: 404 })
  })
  const links = []
  for (const index of ['index.html', 'Dark/index.html']) {
    await p.goto(path + index)
    links.push(...(await p.locator('a[href$=".svg"]').evaluateAll((list) => list.map((n) => n.href))))
  }
  assert.equal(links.length, 92)
  let layers = 0
  const overflows = []
  for (const link of links) {
    await p.goto(link)
    const result = await p.evaluate(() => {
      const root = document.documentElement
      const hasErrors = !!document.querySelector('parsererror')
      const width = Number(root.getAttribute('width'))
      const labels = Array.from(document.querySelectorAll('text')).filter(
        (t) => t.parentNode === root || t.getAttribute('text-anchor'),
      )
      const overflow = labels
        .filter((t) => {
          const r = t.getBoundingClientRect()
          return r.left < -2 || r.right > width + 2
        })
        .map((t) => t.textContent)
      return { hasErrors, layers: document.querySelectorAll('g').length, overflow }
    })
    assert.equal(result.hasErrors, false, link)
    assert(result.layers > 1)
    layers += result.layers
    if (result.overflow.length) overflows.push([link, result.overflow])
  }
  assert.deepEqual(overflows, [])
  console.log(links.length, 'SVG documents parsed,', layers, 'layer groups.')
} finally {
  await browser.close()
}
