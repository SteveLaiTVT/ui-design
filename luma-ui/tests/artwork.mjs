import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { unzipSync, strFromU8 } from 'fflate'
import { getBrowser, start } from './browser-utils.mjs'
import { singleVariant } from '../scripts/design/sheets.ts'
import { createTheme } from '../dist/index.js'

const files = unzipSync(
  await readFile(process.env.LUMA_DESIGN_FILE ?? 'public/downloads/luma-design-kit.zip'),
  { filter: (item) => item.name === 'Figma/code.js' },
)
const plugin = strFromU8(files['Figma/code.js'])
const data = JSON.parse(plugin.slice('var KIT = '.length, plugin.indexOf(';\n')))
const browser = await getBrowser()

async function validateDrawings() {
  const page = await browser.newPage()
  const all = new Set()
  for (const component of data.components) {
    const images = []
    for (const [index, variant] of component.variants.entries()) {
      for (const mode of ['light', 'dark']) {
        for (const scene of variant.content.image ? [true, false] : [false]) {
          const out = singleVariant(data, component.id, index, mode, scene)
          assert(
            out.width > 0 && out.height > 0 && out.viewWidth >= out.width && out.viewHeight >= out.height,
          )
          assert(!all.has(out.filename), out.filename)
          all.add(out.filename)
          if (scene) assert(out.markup.includes('data:image/jpeg;base64,'), out.filename)
          assert.doesNotMatch(
            out.markup.replace(/data:image[^"]+/g, ''),
            /NaN|undefined|Infinity|<script|<foreignObject/,
          )
          images.push(out)
        }
      }
    }
    const broken = await page.evaluate(async (items) => {
      const issues = []
      const parser = new DOMParser()
      const surface = document.createElement('canvas')
      const ctx = surface.getContext('2d', { willReadFrequently: true })
      for (const { filename, markup } of items) {
        try {
          const doc = parser.parseFromString(markup, 'image/svg+xml')
          if (doc.querySelector('parsererror') || !doc.querySelector('g')) throw new Error('invalid SVG')
          for (const node of doc.querySelectorAll('image')) {
            if (!node.getAttribute('xlink:href')?.startsWith('data:image/jpeg;'))
              throw new Error('missing media')
          }
          const url = URL.createObjectURL(new Blob([markup], { type: 'image/svg+xml' }))
          try {
            const image = new Image()
            image.src = url
            await image.decode()
            surface.width = image.naturalWidth
            surface.height = image.naturalHeight
            ctx.drawImage(image, 0, 0)
            const pixels = ctx.getImageData(0, 0, surface.width, surface.height).data
            if (!pixels.some((n, i) => i % 4 === 3 && n > 8)) throw new Error('no visible pixels')
          } finally {
            URL.revokeObjectURL(url)
          }
        } catch (err) {
          issues.push([filename, err.message])
        }
      }
      return issues
    }, images)
    assert.deepEqual(broken, [], component.id + ' ' + JSON.stringify(broken))
  }
  await page.close()
  console.log('Decoded', all.size, 'individual SVGs including both modes and optional scenery.')
}
async function exportArtwork(width) {
  const {
    page: p,
    context,
    button,
    frame,
    load,
    errors,
  } = await start(browser, width, width === 320 ? 610 : 840)
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  try {
    await load('#/components/Button?variant=liquid&size=lg&loading=true')
    const trigger = button('设计稿')
    await trigger.click()
    const art = p.locator('.artwork-dialog')
    const hit = (label) => button(label, art).click()
    const preview = art.locator('.artwork-paper img')
    await preview.waitFor({ timeout: 18000 })
    const svg = async () => {
      await frame()
      return preview.evaluate(async (image) => {
        await image.decode()
        return decodeURIComponent(image.src.slice(image.src.indexOf(',') + 1))
      })
    }
    const save = async (expected) => {
      const future = p.waitForEvent('download')
      await hit('下载 SVG')
      const file = await future
      assert.equal(file.suggestedFilename(), expected)
      return readFile(await file.path(), 'utf8')
    }
    assert.match(await svg(), /<title>Button-liquid-lg-loading-light-scene/)
    const scene = await save('Button-liquid-lg-loading-light-scene.svg')
    assert(scene.includes('data:image/jpeg;base64,'))
    await art.getByRole('switch', { name: '示例底图' }).press('Space')
    await art.getByText('深色', { exact: true }).click()
    const single = await svg()
    assert(!single.includes('data:image'))
    assert.match(single, /<title>Button-liquid-lg-loading-dark/)
    await hit('复制 SVG')
    await button('已复制', art).waitFor()
    assert.equal(await p.evaluate(() => navigator.clipboard.readText()), single)
    assert.equal(await save('Button-liquid-lg-loading-dark.svg'), single)
    await hit('下一个变体')
    assert.match(await svg(), /liquid-lg-disabled-dark/)
    await hit('上一个变体')
    await hit('实色')
    await hit('中')
    await hit('默认')
    assert.match(await svg(), /solid-md-default-dark/)
    assert((await svg()).includes(createTheme({ mode: 'dark' }).colors.primary))
    assert.deepEqual(
      await art.evaluate((el) => {
        const root = el.querySelector('.lu-dialog-body')
        const bounds = root.getBoundingClientRect()
        return [
          ...el.querySelectorAll(
            '.artwork-choices button,.artwork-actions button,.artwork-nav label,img',
          ),
        ]
          .filter((n) => {
            const box = n.getBoundingClientRect()
            return box.left < bounds.left - 1 || box.right > bounds.right + 1
          })
          .map((n) => n.outerHTML.slice(0, 120))
      }),
      [],
    )
    await p.keyboard.press('Escape')
    await art.waitFor({ state: 'detached' })
    await p.locator('.knob-head button:focus').waitFor()
    await frame()
    assert.equal(await p.locator('.inspector').count(), 1)
    await p.keyboard.press('Escape')
    await p.locator('.inspector').waitFor({ state: 'detached' })
    await button('湖水蓝').click()
    await p.locator('[data-sample="Input"] h2 button').click()
    await trigger.click()
    await hit('聚焦')
    const colored = await svg()
    assert(colored.includes(createTheme({ seed: '#347aff' }).colors.primary))
    assert.deepEqual(errors, [])
    console.log(width, '· individual SVG, appearance, clipboard, theme and dialog focus OK')
  } finally {
    await context.close()
  }
}
try {
  if (!process.env.LUMA_SKIP_VECTOR_CHECK) await validateDrawings()
  if (!process.env.LUMA_DESIGN_FILE) {
    for (const width of [1440, 320]) await exportArtwork(width)
  }
} finally {
  await browser.close()
}
