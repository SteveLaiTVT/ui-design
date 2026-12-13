import assert from 'node:assert/strict'
import { components } from '../src/site/catalog.ts'
import { getBrowser, start } from './browser-utils.mjs'
const browser = await getBrowser()
const issues = []
try {
  const widths = (process.env.LUMA_SIZES ?? '1440,375,320').split(',').map(Number)
  for (const width of widths) {
    const { page, load, frame, context, errors } = await start(browser, width, 850)
    await load()
    console.log(width, 'opened')
    const mode = width === 375 ? 'dark' : 'light'
    if (mode === 'dark') await page.locator('.mode-toggle').click()
    for (const item of components) {
      await page.evaluate((id) => (location.hash = '#/components/' + id), item.id)
      await page
        .locator('.inspect-layout [data-example="' + item.id + '"]')
        .waitFor({ state: 'attached' })
      await frame()
      const snapshot = await page.evaluate(() => {
        const inspect = document.querySelector('.inspector')
        const body = inspect.querySelector('.lu-dialog-body')
        const stage = inspect.querySelector('.live-stage')
        const sample = stage.firstElementChild
        const area = stage.getBoundingClientRect()
        const bounds = sample.getBoundingClientRect()
        const errors = []
        if (body.scrollWidth > body.clientWidth + 1)
          errors.push('body overflow ' + (body.scrollWidth - body.clientWidth))
        if (bounds.width < 1 || bounds.height < 1) errors.push('missing preview')
        if (stage.scrollWidth > stage.clientWidth + 1)
          errors.push('stage overflow ' + (stage.scrollWidth - stage.clientWidth))
        for (const el of stage.querySelectorAll(
          'button, input, textarea, .lu-avatar, .lu-btn, .lu-stepper, img',
        )) {
          const box = el.getBoundingClientRect()
          if (box.width > 1 && (box.left < area.left - 1 || box.right > area.right + 1))
            errors.push(
              (el.className || el.tagName) + ' outside ' + [box.left - area.left, box.right - area.right],
            )
        }
        return errors
      })
      if (snapshot.length) issues.push([width, item.id, ...snapshot])
      if (width !== 375) {
        await page.locator('.inspector-tabs button').nth(1).click()
        await page.locator('.matrix-grid .live-stage').first().waitFor()
        const info = await page.evaluate(() => {
          const rows = [...document.querySelectorAll('.matrix-grid .live-stage')]
          const max = Math.max(...rows.map((e) => e.scrollWidth - e.clientWidth))
          const container = document.querySelector('.inspector .lu-dialog-body')
          return [max, container.scrollWidth - container.clientWidth, rows.length]
        })
        if (Math.max(info[0], info[1]) > 1 || info[2] !== item.controls[0].values.length)
          issues.push([width, item.id, 'matrix', ...info])
      }
      if (width === 1440) {
        await page.locator('.inspector-tabs button').nth(2).click()
        await page.locator('.api-table').waitFor()
      }
    }
    console.log(width, 'complete', issues.length, errors.length)
    issues.push(...new Set(errors))
    await context.close()
  }
} finally {
  await browser.close()
}
console.log(JSON.stringify(issues, null, 2))
assert.deepEqual(issues, [])
