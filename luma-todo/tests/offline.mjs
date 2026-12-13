import { getBrowser, click, delay } from './helpers.mjs'
import { readFile } from 'node:fs/promises'
import { unzipSync } from 'fflate'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
const b = await getBrowser()
const sum = (src) => createHash('sha256').update(src).digest('hex')
const dir = '../dist/downloads/'
const data = [
  ['Luma-Todo.html', 'Luma-Todo.zip', 'release/Luma-Todo.html'],
  ['Luma-Todo-Classic.html', 'Luma-Design.zip', 'release/Luma-Todo-Classic.html'],
  ['Luma-Layouts.html', 'Luma-Design.zip', '../luma-layouts/output/Luma-Layouts.html'],
  ['Luma-UI.html', 'Luma-Design.zip', '../luma-ui/release/Luma-UI.html'],
]
try {
  for (const [name, zip, path] of data) {
    const file = unzipSync(await readFile(dir + zip), { filter: (f) => f.name === name })[name]
    assert.ok(file, name)
    const source = Buffer.from(file)
    assert.equal(sum(source), sum(await readFile(path)))
    const p = await b.newPage({
      viewport: { width: 1366, height: 900 },
      locale: 'zh-CN',
      colorScheme: 'light',
      reducedMotion: 'reduce',
      offline: true,
      serviceWorkers: 'block',
    })
    p.setDefaultTimeout(20000)
    p.setDefaultNavigationTimeout(30000)
    const errors = [],
      net = []
    const href = 'https://offline.invalid/' + name
    await p.route('**/*', async (route) => {
      const url = route.request().url()
      if (url.startsWith(href))
        return route.fulfill({ contentType: 'text/html; charset=utf-8', body: source })
      net.push(url.slice(0, 90))
      return route.abort()
    })
    p.on('pageerror', (err) => errors.push(err.message.slice(0, 130)))
    await p.goto(href, { waitUntil: 'domcontentloaded' })
    await p.waitForSelector('button')
    await p.evaluate(() => document.fonts.ready)
    await delay(p, 340)
    const ui = await p.evaluate(() => ({
      title: document.title,
      text: document.body.innerText.length,
      controls: document.querySelectorAll('button').length,
      missing: [...document.images].filter((i) => i.complete && !i.naturalWidth).length,
    }))
    console.log(name, JSON.stringify(ui), net, errors)
    assert.deepEqual(errors, [])
    assert.deepEqual(net, [])
    assert.ok(ui.text > 50 && ui.controls > 5 && ui.missing === 0)
    if (name === 'Luma-Todo.html') {
      await p.locator('.question .other').click()
      await click(p, '我有别的想法')
      await p.locator('textarea').fill('选上午第一班，我还想去趟办公室。')
      await click(p, '确认回复')
      await p.locator('[data-task=hangzhou]').waitFor()
      await p.reload()
      await p.locator('[data-task=hangzhou]').click()
      await p.getByText('已记录你的选择', { exact: true }).waitFor()
      await click(p, '关闭')
      await click(p, '示例空间')
      await p.getByText('多端预览', { exact: true }).click()
      await p.frameLocator('iframe').first().locator('[data-task=hangzhou]').waitFor()
      await click(p, '对比')
      await p.waitForFunction(
        () =>
          [...document.querySelectorAll('iframe')].filter((x) =>
            x.contentDocument?.querySelector('[data-task=hangzhou]'),
          ).length === 3,
      )
      assert.deepEqual(errors, [])
      assert.deepEqual(net, [])
      console.log('Offline choices, reload, three synced previews passed')
    }
    await p.close()
  }
} finally {
  await b.close()
}
