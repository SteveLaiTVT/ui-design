import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { getBrowser, start } from './browser-utils.mjs'
const browser = await getBrowser()
try {
  const { page, button, errors, context, frame } = await start(browser, 1370, 890)
  const entry = 'http://127.0.0.1:4766/Luma-UI.html'
  const stray = []
  await context.route('**/*', (route) => {
    const req = route.request()
    if (req.url() === entry && req.resourceType() === 'document')
      return route.fulfill({ path: 'release/Luma-UI.html', contentType: 'text/html;charset=utf-8' })
    stray.push(req.url().slice(0, 90))
    return route.abort()
  })
  await page.goto(entry)
  await context.setOffline(true)
  await page.locator('[data-sample=Button]').waitFor()
  await page.evaluate(() => document.fonts.ready)
  await frame()
  assert.equal(await page.locator('article').count(), 42)
  const img = await page.evaluate(async () => {
    const imgs = [...document.images]
    await Promise.all(imgs.map((i) => i.decode()))
    return imgs.every((i) => i.src.startsWith('data:') && i.naturalWidth > 0)
  })
  assert.equal(img, true)
  await button('播放').click()
  await page.waitForFunction(() => document.querySelector('audio')?.currentTime > 52.12)
  await button('暂停').click()
  await button('主题设置').click()
  await button('从蔚蓝海湾取色').click()
  await page.locator('.picked button').first().waitFor()
  const color = await page.locator('.color-text').inputValue()
  assert.notEqual(color, '#7055FF')
  await button('完成').click()
  await page.locator('[data-sample=Button] h2 button').click()
  await page.locator('.inspector').waitFor()
  await button('设计稿').click()
  await page.locator('.artwork-dialog img').waitFor()
  const drawing = page.waitForEvent('download')
  await button('下载 SVG').click()
  const asset = await drawing
  assert.equal(asset.suggestedFilename(), 'Button-solid-md-default-light.svg')
  assert.ok((await readFile(await asset.path(), 'utf8')).startsWith('<svg'))
  await page.keyboard.press('Escape')
  await page.locator('.artwork-dialog').waitFor({ state: 'detached' })
  await page.keyboard.press('Escape')
  await page.locator('.inspector').waitFor({ state: 'hidden' })
  await button('下载资源').click()
  for (const name of ['luma-ui-1.0.0.tgz', 'luma-assets.zip', 'luma-design-kit.zip']) {
    const download = page.waitForEvent('download', { timeout: 22000 })
    await page.locator('a[download="' + name + '"]').click()
    const file = await download
    assert.equal(file.suggestedFilename(), name)
    const content = await readFile(await file.path())
    const original = await readFile('public/downloads/' + name)
    assert(content.equals(original), name + ' did not match original')
    console.log('Embedded archive OK', name, content.length + ' bytes')
  }
  const pending = page.waitForEvent('download', { timeout: 22000 })
  await page.getByText('用当前主题导出设计包', { exact: true }).click()
  const custom = await pending
  assert.equal(custom.suggestedFilename(), 'luma-kit-' + color.toLowerCase().slice(1) + '.zip')
  assert((await readFile(await custom.path())).length > 3e6)
  await page.keyboard.press('Escape')
  for (const name of ['设计基础', '场景示例', '使用指南']) {
    await page.locator('nav').getByText(name, { exact: true }).click()
    await page.getByRole('heading', { level: 1, name }).waitFor()
    await frame()
  }
  assert.deepEqual(stray, [])
  assert.deepEqual(errors, [])
  console.log(
    'No external requests while offline. Dynamic color, audio, dialogs, navigation and all three archives OK.',
  )
} finally {
  await browser.close()
}
