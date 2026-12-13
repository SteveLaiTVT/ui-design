import { getBrowser } from '../luma-ui/tests/browser-utils.mjs'
import assert from 'node:assert/strict'
import { unzipSync } from 'fflate'
import { readFile } from 'node:fs/promises'

const files = unzipSync(await readFile('dist/downloads/Luma-Design.zip'))
const types = {
  html: 'text/html; charset=utf-8',
  css: 'text/css; charset=utf-8',
  svg: 'image/svg+xml',
  webp: 'image/webp',
}
const browser = await getBrowser()
try {
  const issues = []
  const page = await browser.newPage({
    offline: true,
    serviceWorkers: 'block',
    locale: 'zh-CN',
    reducedMotion: 'reduce',
    viewport: { width: 1440, height: 900 },
  })
  page.setDefaultTimeout(30000)
  page.on('pageerror', (error) => issues.push(error.message.slice(0, 140)))
  const base = new URL('https://offline.invalid/Luma 本地界面/').href
  await page.route('**/*', (route) => {
    const url = route.request().url()
    const name = url.startsWith(base) ? decodeURIComponent(url.slice(base.length).split(/[?#]/)[0]) : ''
    const type = types[name.split('.').at(-1)]
    if (type && Object.hasOwn(files, name))
      return route.fulfill({ contentType: type, body: Buffer.from(files[name]) })
    issues.push(url.slice(0, 128))
    return route.abort()
  })
  for (const [name, selector] of [
    ['Luma-UI.html', '[data-sample=Button]'],
    ['Luma-Layouts.html', 'iframe'],
    ['Luma-Todo.html', '.question'],
    ['Luma-Todo-Classic.html', '.question'],
  ]) {
    await page.goto(base + 'index.html')
    await page.evaluate(() => Promise.all(Array.from(document.images, (i) => i.decode())))
    await page.locator('a[href="' + name + '"]').click()
    await page.locator(selector).first().waitFor()
    if (name === 'Luma-Layouts.html')
      await page.waitForFunction(
        () =>
          Array.from(document.querySelectorAll('iframe')).filter((f) =>
            f.contentDocument?.querySelector('.device-root'),
          ).length === 3,
      )
    await page.evaluate(() => document.fonts.ready)
    assert.deepEqual(issues, [])
    console.log('Offline archive', name, await page.title())
  }
} finally {
  await browser.close()
}
