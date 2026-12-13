import { baseUrl, getBrowser } from './browser-utils.mjs'
import assert from 'node:assert/strict'
const problems = []
import { AxeBuilder } from '@axe-core/playwright'
const browser = await getBrowser()
const ctx = await browser.newContext({ locale: 'zh-CN', viewport: { width: 1440, height: 990 } })
const p = await ctx.newPage()
p.on('pageerror', (e) => console.log(e))
const check = async (label) => {
  const result = await new AxeBuilder({ page: p })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
    .analyze()
  console.log(
    label,
    result.violations.length,
    result.violations.map((test) => [test.id, test.nodes.length]),
  )
  for (const v of result.violations) {
    problems.push([label, v.id])
    console.log(v.id, v.impact, v.description)
    for (const n of v.nodes.slice(0, 60))
      console.log(' ', n.target[0], n.failureSummary?.split('\n').at(-1).slice(0, 230))
  }
}
try {
  await p.goto(baseUrl, { waitUntil: 'networkidle' })
  const btn = (name) => p.getByRole('button', { name, exact: true })
  const sample = async (label) => {
    await p.waitForTimeout(450)
    await check(label)
  }
  await check('Gallery')
  await btn('主题设置').click()
  await sample('Theme')
  await p.keyboard.press('Escape')
  await btn('切换深色模式').click()
  await sample('Dark')
  await btn('切换浅色模式').click()
  await p.locator('[data-sample=Button] h2 button').click()
  await sample('Button inspector')
  await btn('设计稿').click()
  await p.locator('.artwork-paper img').waitFor()
  await sample('Export SVG')
  await p.keyboard.press('Escape')
  await p.locator('.artwork-dialog').waitFor({ state: 'detached' })
  await p.keyboard.press('Escape')
  await p.getByRole('link', { name: '设计基础', exact: true }).click()
  await sample('Foundations')
  await btn('表面材质').click()
  await sample('Material')
  await p.getByRole('link', { name: '场景示例', exact: true }).click()
  await sample('Scenes')
  await p.getByRole('link', { name: '使用指南', exact: true }).click()
  await sample('Guide')
  await p.locator('.nav-download').click()
  await sample('Download')
  await p.keyboard.press('Escape')
  await p.goto(baseUrl, { waitUntil: 'networkidle' })
  await p.setViewportSize({ width: 390, height: 850 })
  await sample('Mobile')
  await p.keyboard.press('Control+k')
  await sample('Search')
  await p.keyboard.press('Escape')
  await btn('打开导航').click()
  await sample('Menu')
  await p.keyboard.press('Escape')
  await btn('切换到列表视图').click()
  await sample('List')
  await p.goto(baseUrl + '#/scenes/shop', { waitUntil: 'networkidle' })
  await btn('立即购买').click()
  await sample('Checkout')
} finally {
  await browser.close()
}

assert.deepEqual(problems, [])
