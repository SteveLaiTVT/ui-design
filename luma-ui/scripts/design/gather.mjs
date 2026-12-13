import { bindModes } from './bindings.mjs'
import { createServer } from 'vite'
import react from '@vitejs/plugin-react'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { getBrowser } from '../../tests/browser-utils.mjs'
import { createTheme } from '../../dist/index.js'
import sharp from 'sharp'
import assert from 'node:assert/strict'

await mkdir('.work/design', { recursive: true })
const server = await createServer({
  configFile: false,
  plugins: [react()],
  server: { host: '127.0.0.1', port: 4765, strictPort: false, hmr: false },
  logLevel: 'error',
})
const browser = await getBrowser()
try {
  await server.listen()
  const p = await browser.newPage({
    viewport: { width: 1640, height: 940 },
    reducedMotion: 'reduce',
    locale: 'zh-CN',
  })
  const errors = []
  p.on('pageerror', (e) => errors.push('error ' + e.message))
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  p.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text().slice(0, 180))
  })
  await p.goto(server.resolvedUrls.local[0] + 'scripts/design/index.html', { waitUntil: 'networkidle' })
  const count = await p.evaluate(() => window.count)
  assert.equal(count, 42, errors.join())
  const collection = []
  const images = new Set()
  const light = createTheme().colors
  const dark = createTheme({ mode: 'dark' }).colors
  const bind = bindModes(light, dark)
  let variants = 0
  function checkLayer(node, id) {
    assert(node.name && node.w > 0 && node.h > 0, id + ' · ' + JSON.stringify(node).slice(0, 350))
    if (node.image) images.add(node.image)
    if (node.fill) assert.match(node.fill.hex, /^#[0-9a-f]{6}$/i)
    node.children?.forEach((child) => checkLayer(child, id))
  }
  function radii(a, b, key) {
    if (!b || b.name !== a.name) return
    if (b.radius && String(b.radius) !== String(a.radius)) (a.radiusModes ??= {})[key] = b.radius
    a.children?.forEach((child, i) => radii(child, b.children?.[i], key))
  }
  for (let index = 0; index < count; index++) {
    const result = await p.evaluate((index) => window.run(index), index)
    if (process.env.REFERENCE === '1')
      await p.locator('#artboard').screenshot({ path: '.work/design/' + result.id + '.png' })
    const night = await p.evaluate((index) => window.run(index, 'dark'), index)
    assert.equal(night.variants.length, result.variants.length)
    result.variants.forEach((v, i) => bind(v.content, night.variants[i].content))
    for (const key of ['compact', 'rounded']) {
      const alternate = await p.evaluate(([n, r]) => window.run(n, 'light', r), [index, key])
      result.variants.forEach((v, i) => radii(v.content, alternate.variants[i].content, key))
    }
    assert(result.variants.length > 1)
    for (const variant of result.variants) checkLayer(variant.content, result.id)
    variants += result.variants.length
    collection.push(result)
    console.log(result.id, result.variants.length)
  }
  const screens = await p.evaluate(() => window.screens())
  assert.equal(screens.length, 3)
  if (process.env.REFERENCE === '1')
    await p.locator('.examples-grid').screenshot({ path: '.work/design/SceneReference.png' })
  const nightScreens = await p.evaluate(() => window.screens('dark'))
  screens.forEach((screen, i) => {
    const { content } = screen
    assert.equal(content.w, 375)
    assert.equal(content.h, 812)
    checkLayer(content, screen.id)
    bind(content, nightScreens[i].content)
  })
  for (const radius of ['compact', 'rounded']) {
    const other = await p.evaluate((r) => window.screens('light', r), radius)
    screens.forEach((screen, i) => radii(screen.content, other[i].content, radius))
  }
  console.log('Screens:', screens.map((s) => s.id).join(' / '))
  assert.deepEqual(errors, [])
  const assets = {}
  for (const image of images) {
    const source = await readFile('src/art/' + image + '.webp')
    const jpeg = await sharp(source).jpeg({ quality: 93, mozjpeg: true }).toBuffer()
    assets[image] = jpeg.toString('base64')
  }
  const payload = { version: '1.0.0', light, dark, images: assets, components: collection, screens }
  await writeFile('scripts/design/fixtures.generated.json', JSON.stringify(payload))
  console.log('OK', count, 'components', variants, 'variants', images.size, 'unique images')
} finally {
  await browser.close()
  await server.close()
}
