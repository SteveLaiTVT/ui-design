import assert from 'node:assert/strict'
import { getBrowser, start } from './browser-utils.mjs'
const browser = await getBrowser()
try {
  for (const touch of [false, true]) {
    const { page, context, button, load, frame, errors } = await start(browser, touch ? 390 : 1320, 845, {
      hasTouch: touch,
      isMobile: touch,
    })
    const pointer = await context.newCDPSession(page)
    const send = (type, pt) =>
      pointer.send('Input.dispatchTouchEvent', { type, touchPoints: pt ? [pt] : [] })
    const press = async (point) => {
      if (touch) await send('touchStart', point)
      else {
        await page.mouse.move(point.x, point.y)
        await page.mouse.down()
      }
    }
    const move = async (point) => {
      if (touch) await send('touchMove', point)
      else await page.mouse.move(point.x, point.y)
    }
    const release = async () => (touch ? send('touchEnd') : page.mouse.up())
    const drag = async (a, b, verify) => {
      await press(a)
      for (let i = 1; i <= 7; i++)
        await move({ x: a.x + ((b.x - a.x) * i) / 7, y: a.y + ((b.y - a.y) * i) / 7 })
      await frame()
      await verify?.()
      await release()
      await frame()
    }
    async function center(target) {
      await target.evaluate((n) => n.scrollIntoView({ block: 'center', behavior: 'instant' }))
      await frame()
      const r = await target.boundingBox()
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
    }
    await load()
    const tabs = page.locator('[data-sample=TabBar] .lu-tabbar')
    await drag(
      await center(tabs.locator('button').first()),
      await center(tabs.locator('button').last()),
      async () => {
        assert.equal(await tabs.locator('[data-sliding]').count(), 1)
        assert.equal(await tabs.locator('[aria-current]').innerText(), '首页')
      },
    )
    assert.equal(await tabs.locator('[aria-current]').innerText(), '我的')
    assert.equal(await tabs.locator('[data-sliding]').count(), 0)
    await button('发现', tabs).click()
    assert.equal(await tabs.locator('[aria-current]').innerText(), '发现')
    const segment = page.locator('[data-sample=Segmented] .lu-segment').first()
    const labels = segment.locator('label')
    await drag(await center(labels.nth(1)), await center(labels.nth(3)))
    assert.equal(await segment.locator('input:checked').inputValue(), 'year')
    await labels.first().click()
    assert.equal(await segment.locator('input:checked').inputValue(), 'day')
    if (touch) {
      const from = await center(labels.first())
      await press(from)
      await move({ x: from.x + 80, y: from.y })
      await send('touchCancel')
      assert.equal(await segment.locator('input:checked').inputValue(), 'day')
    }
    const carousel = page.locator('[data-sample=Carousel] .lu-carousel')
    const photo = await center(carousel)
    await drag({ x: photo.x + 55, y: photo.y }, { x: photo.x - 56, y: photo.y })
    assert.equal(await carousel.locator('[data-active=true] img').getAttribute('alt'), '暮光湖畔')
    const trigger = button('分享给朋友')
    await trigger.click()
    const sheet = page.locator('.lu-dialog[data-variant=bottom]')
    const header = sheet.locator('.lu-dialog-head')
    await header.waitFor()
    await sheet.evaluate((n) => Promise.all(n.getAnimations().map((a) => a.finished)))
    await frame()
    const box = await header.boundingBox()
    const startAt = { x: box.x + box.width / 2, y: box.y + 12 }
    await drag(startAt, { x: startAt.x, y: startAt.y + 21 })
    assert.equal(await sheet.getAttribute('data-state'), 'open')
    const original = (await sheet.boundingBox()).y
    await drag(startAt, { x: startAt.x, y: startAt.y + 100 }, async () => {
      assert((await sheet.boundingBox()).y > original + 73, 'Sheet did not follow the contact')
    })
    await sheet.waitFor({ state: 'detached' })
    await page.waitForFunction(() => document.activeElement?.textContent === '分享给朋友')
    await trigger.click()
    await sheet.waitFor()
    await frame()
    await page.keyboard.press('Escape')
    await sheet.waitFor({ state: 'detached' })
    assert.deepEqual(errors, [])
    await context.close()
    console.log(touch ? 'touch' : 'mouse', '· commit, cancel, tap, carousel, sheet movement and focus OK')
  }
} finally {
  await browser.close()
}
