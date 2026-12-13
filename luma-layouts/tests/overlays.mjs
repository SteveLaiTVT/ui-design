import assert from 'node:assert/strict'
import { start, getBrowser, ready, go, shot } from './setup.mjs'
import { writeFile } from 'node:fs/promises'
const browser = await getBrowser()
const failures = [],
  geometry = []
try {
  const { p, issues } = await start(browser, 1360, 975, '#/library/book')
  const f = p.frames()[1]
  const test = async (label) => {
    const r = await f.evaluate(() => {
      const el = [
        ...document.querySelectorAll(
          '.lu-dialog,.lu-popover,.lu-menu,.lu-tooltip,[role=listbox],[data-radix-popper-content-wrapper]',
        ),
      ].filter((n) => n.getBoundingClientRect().width > 2)
      const W = innerWidth,
        H = innerHeight
      const layout = document.documentElement.dataset.layout
      const hits = []
      const rects = el.map((n) => {
        const box = n.getBoundingClientRect()
        const coords = [box.left, box.top, box.right, box.bottom].map((v) => Math.round(v))
        if (layout === 'book' && box.left < W / 2 + 9 && box.right > W / 2 - 9)
          hits.push('over book seam')
        if (layout === 'table' && box.top < H / 2 + 9 && box.bottom > H / 2 - 9)
          hits.push('over horizontal seam')
        if (box.left < -0.6 || box.right > W + 0.6 || box.top < -0.6 || box.bottom > H + 0.6)
          hits.push('out of bounds')
        return [n.className || n.getAttribute('role') || 'wrapper', coords]
      })
      return { W, H, layout, rects, hits }
    })
    geometry.push([label, r])
    if (!r.rects.length || r.hits.length) failures.push([label, r])
    if (label.includes('DatePicker') || label.includes('Theme') || r.hits.length)
      await shot(p, 'overlay-' + label)
  }
  const wait = async () => {
    await p.waitForTimeout(145)
    await ready(p)
  }
  for (const [a, choice] of [
    ['narrow', 2],
    ['vertical', 3],
    ['table', 6],
    ['external', 0],
  ]) {
    await p.locator('.presets select').selectOption({ index: choice })
    await wait()
    const phone = a === 'external'
    for (const id of ['Dialog', 'Sheet', 'Popover', 'Menu', 'Select', 'DatePicker', 'Tooltip']) {
      if (phone) {
        if (await f.locator('.component-detail').count())
          await f.getByRole('button', { name: '返回组件库' }).click()
        await f.locator('[data-sample=' + id + '] h2 button').evaluate((n) => n.click())
      } else await f.locator('.catalog-row[data-id=' + id + ']').evaluate((n) => n.click())
      await f.waitForSelector('.component-detail[data-id=' + id + ']')
      const target = f
        .locator('.detail-intro .live-stage button,.detail-intro .live-stage [role=combobox]')
        .first()
      if (id === 'Tooltip') {
        await target.focus()
        await p.waitForTimeout(450)
      } else await target.click()
      await wait()
      await test(a + '-' + id)
      await p.keyboard.press('Escape')
      await wait()
    }
    if (phone && (await f.locator('.component-detail').count()))
      await f.getByRole('button', { name: '返回组件库' }).click()
    await f.getByRole('button', { name: '快捷设置' }).first().click()
    await f.getByRole('button', { name: '主题设置', exact: true }).first().click()
    await wait()
    await test(a + '-Theme')
    await p.keyboard.press('Escape')
    await wait()
  }
  await p.close()
  assert.deepEqual(issues, [])
  assert.deepEqual(failures, [])
  console.log('measured', geometry.length, 'issues', issues.length, JSON.stringify(issues).slice(0, 370))
  console.log(
    'needs review',
    failures.map(([label, r]) => [label, r.rects.map((i) => i.join(' '))]),
  )
} finally {
  await writeFile('.checks/overlays.json', JSON.stringify({ geometry, failures }, null, 1))
  await browser.close()
}
