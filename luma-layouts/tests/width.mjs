import { start, getBrowser, ready, go, shot } from './setup.mjs'
import assert from 'node:assert/strict'
const b = await getBrowser()
try {
  const { p, issues } = await start(b, 390, 844, '#/library/book', { hasTouch: true, isMobile: true })
  const sizes = [320, 344, 360, 375, 390, 400, 412, 428, 480, 600, 690, 768, 834, 1024, 1366, 1440]
  for (const width of sizes) {
    await p.setViewportSize({ width, height: 844 })
    await ready(p)
    const controls = await p.locator('.presets').evaluate((n) => {
      const range = n.querySelector('input[type=range]'),
        num = n.querySelector('input[type=text]')
      return [
        n.scrollWidth - n.clientWidth,
        range.clientWidth,
        num.clientWidth,
        n.getBoundingClientRect().right - n.querySelector('b').getBoundingClientRect().right,
      ]
    })
    console.log(width, controls)
    assert.ok(controls[0] <= 1 && controls[1] >= 41 && controls[2] >= 30 && controls[3] >= -0.5)
    if (width === 390 || width === 320 || width === 360) await shot(p, 'toolbar-' + width)
  }
  await p.setViewportSize({ width: 320, height: 680 })
  await ready(p, 1)
  const width = p.getByLabel('输入宽度')
  await width.tap()
  await width.fill('688')
  await width.press('Enter')
  await p.waitForFunction(() => document.querySelector('iframe').width === '688')
  assert.equal(await p.frames()[1].locator('html').getAttribute('data-layout'), 'book')
  await go(p, '悬停')
  await go(p, '外屏')
  await p.waitForFunction(() => document.querySelector('iframe').width === '360')
  assert.equal(await p.frames()[1].locator('.demo-card').count(), 42)
  console.log('Small-screen type and tap passed')
  assert.deepEqual(issues, [])
} finally {
  await b.close()
}
