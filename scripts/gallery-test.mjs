import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { getBrowser } from '../luma-ui/tests/browser-utils.mjs'

export async function checkGallery(base) {
  const browser = await getBrowser()
  const issues = []
  try {
    const origin = new URL(base).origin
    const page = await browser.newPage({
      viewport: { width: 1440, height: 960 },
      locale: 'zh-CN',
      reducedMotion: 'reduce',
      acceptDownloads: true,
    })
    page.setDefaultTimeout(18000)
    page.on('pageerror', (error) => issues.push(error.message.slice(0, 180)))
    page.on('response', (r) => {
      if (r.status() >= 400) issues.push(r.status() + ' ' + r.url().slice(0, 120))
    })
    page.on('request', (request) => {
      const url = new URL(request.url())
      if (url.protocol.startsWith('http') && (url.origin !== origin || url.pathname.includes('/api/')))
        issues.push(url.href.slice(0, 150))
    })
    await page.goto(base)
    await page.locator('main h2').first().waitFor()
    assert.equal(await page.locator('main h2').count(), 3)
    for (const width of [320, 390, 720, 834, 1024, 1440]) {
      await page.setViewportSize({ width, height: 940 })
      const ok = await page.evaluate(async () => {
        await document.fonts.ready
        await Promise.all(Array.from(document.images, (i) => i.decode()))
        return (
          document.documentElement.scrollWidth <= innerWidth &&
          [...document.querySelectorAll('main a')].every((a) => {
            const box = a.getBoundingClientRect()
            return box.width > 0 && box.left >= 0 && box.right <= innerWidth
          })
        )
      })
      assert.ok(ok, 'Gallery width ' + width)
    }
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('header .pill').click(),
    ])
    assert.equal(download.suggestedFilename(), 'Luma-Design.zip')
    const actual = await readFile(await download.path())
    assert.ok(actual.equals(await readFile('dist/downloads/Luma-Design.zip')))
    for (const [route, selector] of Object.entries({
      ui: '.app main',
      layouts: 'iframe',
      todo: '.app .question',
      classic: '.app .question',
    })) {
      await page.goto(base)
      const link = page.locator('a[href="' + route + '/"]')
      await link.click()
      await page.waitForURL(new RegExp('/' + route + '/'))
      await page.locator(selector).first().waitFor()
      if (route === 'layouts') {
        await page.waitForFunction(
          () =>
            Array.from(document.querySelectorAll('iframe')).filter((f) =>
              f.contentDocument?.querySelector('.device-root'),
            ).length === 3,
        )
      }
      if (route === 'ui') {
        assert.equal(await page.locator('[data-sample]').count(), 42)
        await page.getByRole('button', { name: '下载资源', exact: true }).first().click()
        await page.locator('a[download="luma-design-kit.zip"]').waitFor()
      }
      if (route === 'todo' || route === 'classic') {
        await page.getByRole('button', { name: '示例空间', exact: true }).first().click()
        await page.getByText('保存与下载', { exact: true }).first().click()
        await page.locator('a[download="Luma-Design.zip"]').waitFor()
        assert.equal(await page.evaluate(() => window.__SERVICE__), undefined)
      }
      const links = await page
        .locator('a[download]')
        .evaluateAll((elements) => elements.map((a) => [a.href, a.download]))
      for (const [href, file] of links) {
        const url = new URL(href)
        if (url.protocol === 'blob:') continue
        assert.equal(url.origin, origin)
        const [status, size] = await page.evaluate(async (url) => {
          const response = await fetch(url, { method: 'HEAD' })
          return [response.status, Number(response.headers.get('content-length'))]
        }, href)
        assert.equal(status, 200, href)
        assert.ok(size > 1000, file)
        assert.equal(url.pathname.split('/').at(-1), file)
      }
      assert.deepEqual(issues, [])
      console.log(route, await page.title(), links.length + ' direct downloads')
    }
  } finally {
    await browser.close()
  }
}
