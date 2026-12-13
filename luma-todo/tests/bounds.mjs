import { getBrowser, open, base, btn, click, shot, ready, delay } from './helpers.mjs'
import assert from 'node:assert/strict'
const b = await getBrowser()
try {
  const { p, issues } = await open(b, 390, 844)
  await p.addInitScript(() => {
    window.__POSTURE__ = new URL(location.href).searchParams.get('pose') || 'flat'
  })
  for (const [posture, widths] of [
    [
      'flat',
      [
        320, 344, 360, 375, 390, 412, 430, 524, 525, 620, 729, 730, 744, 834, 1024, 1194, 1366, 1440,
        1920,
      ],
    ],
    ['book', [590, 596, 672, 720, 768, 884, 1024]],
    ['table', [378, 660, 840, 1030]],
  ]) {
    await p.goto(base + '?pose=' + posture)
    for (const w of widths) {
      const h = w === 390 ? 844 : w === 720 ? 820 : posture === 'table' ? 780 : 900
      await p.setViewportSize({ width: w, height: h })
      await ready(p)
      await p.waitForSelector(
        '[data-geometry=' + (posture === 'flat' ? (w < 730 ? 'phone' : 'wide') : posture) + '] .question',
      )
      const hit = await p.evaluate(() => {
        const nodes = document.querySelectorAll(
          'html,body,.app,.workspace,.browse,.second,.sheet,.task-row,.group,.tabs,.app-header,.dock,.question,.steps,.step-body',
        )
        return [...nodes]
          .filter((n) => n.scrollWidth - n.clientWidth > 2)
          .map((n) => [n.className || n.tagName, n.scrollWidth, n.clientWidth])
      })
      assert.deepEqual(hit, [], posture + ' ' + w + ' ' + JSON.stringify(hit))
      if (w === 390 || w === 720 || w === 840) await shot(p, 'bounds-' + w)
      if (w === 720 || w === 390) {
        await click(p, '已完成')
        await p.locator('.sheet [data-task]').first().waitFor()
        await click(p, '全部任务')
        await p.locator('.question').waitFor()
      }
    }
    console.log(posture, widths.length)
  }
  assert.deepEqual(issues, [])
  console.log('all geometry bounds clean')
} finally {
  await b.close()
}
