import { getBrowser, open, base, btn, click, shot, ready, delay } from './helpers.mjs'
import assert from 'node:assert/strict'
const b = await getBrowser()
try {
  const { p, issues } = await open(b, 1440, 960, base + '?preview=phone')
  const frame = () => p.frameLocator('iframe').first()
  await frame().locator('.question').first().waitFor()
  await shot(p, 'preview-phone')
  for (const [name, kind] of [
    ['手机', 'phone'],
    ['折叠屏', 'fold'],
    ['平板', 'tablet'],
  ]) {
    await click(p, name)
    const sel = p.locator('.lab-tools select')
    const items = await sel
      .locator('option')
      .evaluateAll((arr) => arr.map((o) => [o.value, o.textContent]))
    for (const [value, text] of items) {
      await sel.selectOption(value)
      await frame().locator('.question').first().waitFor({ state: 'visible' })
      const inner = await frame()
        .locator('.app')
        .evaluate((e) => [e.offsetWidth, e.dataset.geometry, e.scrollWidth, window.innerWidth])
      console.log(kind, value, inner)
      assert.equal(inner[3], Number(value))
      assert.ok(inner[0] >= inner[2] - 1)
      assert.equal(
        inner[1],
        text.startsWith('双页')
          ? 'book'
          : text.startsWith('悬停')
            ? 'table'
            : Number(value) < 730
              ? 'phone'
              : 'wide',
      )
    }
    await sel.selectOption(kind === 'fold' ? '720' : kind === 'phone' ? '390' : '834')
    await frame().locator('.question').first().waitFor()
  }
  await click(p, '对比')
  await p.waitForFunction(
    () =>
      document.querySelectorAll('iframe').length === 3 &&
      Array.from(document.querySelectorAll('iframe')).every((f) =>
        f.contentDocument.querySelector('.question'),
      ),
  )
  await shot(p, 'preview-all')
  await frame().locator('.question .other').click()
  await frame().getByRole('button', { name: '确认选择' }).click()
  await p.waitForFunction(() =>
    Array.from(document.querySelectorAll('iframe')).every((f) =>
      f.contentDocument.querySelector('[data-task=hangzhou]'),
    ),
  )
  await shot(p, 'preview-sync')
  await click(p, '折叠屏')
  await frame().locator('[data-task=hangzhou]').waitFor()
  await p.setViewportSize({ width: 390, height: 844 })
  await shot(p, 'preview-small')
  await click(p, '原始尺寸')
  await shot(p, 'preview-zoom')
  await p.locator('.back-link').click()
  await p.locator('[data-task=hangzhou]').waitFor()
  assert.deepEqual(issues, [])
  console.log('OK')
} finally {
  await b.close()
}
