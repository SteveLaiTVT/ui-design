import { getBrowser, base, click, ready, shot, delay, open } from './helpers.mjs'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const browser = await getBrowser()
try {
  const context = await browser.newContext({
    reducedMotion: 'reduce',
    locale: 'zh-CN',
    viewport: { width: 1040, height: 860 },
  })
  const pages = await Promise.all([context.newPage(), context.newPage()])
  const errors = []
  await Promise.all(
    pages.map(async (p) => {
      p.setDefaultTimeout(8200)
      p.on('pageerror', (e) => errors.push(e.message))
      await p.goto(base)
      await p.locator('.question').waitFor()
    }),
  )
  const [a, b] = pages
  await click(a, '其他选项')
  await click(b, '选 08:20')
  await a.locator('[data-task=hangzhou]').waitFor()
  await a.locator('dialog').waitFor({ state: 'hidden' })
  await click(b, '撤回')
  await a.locator('.question').waitFor()
  await Promise.all(
    pages.map(async (p, i) => {
      await click(p, '文字添加任务')
      await click(p, '手动填写')
      await p.getByLabel('任务名称').fill('同步验证' + i)
    }),
  )
  await Promise.all(pages.map((p) => p.getByLabel('任务名称').press('Enter')))
  await Promise.all(
    pages.map(async (p) => {
      for (const i of [0, 1])
        await p
          .locator('.sheet')
          .getByText('同步验证' + i, { exact: true })
          .waitFor()
      assert.equal(await p.locator('.sheet .simple').count(), 2)
      await p.locator('.sheet').getByText('同步验证0', { exact: true }).click()
      await click(p, '编辑任务')
    }),
  )
  await a.getByLabel('任务名称').fill('保留这次修改')
  await b.getByLabel('任务名称').fill('不应覆盖')
  await click(a, '保存修改')
  await a.locator('.task-heading').getByText('保留这次修改').waitFor()
  await click(b, '保存修改')
  await b.locator('dialog .error').waitFor()
  assert.equal(await b.getByLabel('任务名称').inputValue(), '不应覆盖')
  await click(b, '取消')
  await b.locator('.task-heading').getByText('保留这次修改').waitFor()
  await click(b, '关闭')
  await click(b, '完成「保留这次修改」')
  await a.locator('.task-heading .phase.done').waitFor()
  await click(a, '关闭')
  await a.locator('.sheet .task-row.done').first().waitFor()
  await a.reload()
  await a.locator('.sheet').getByText('保留这次修改', { exact: true }).waitFor()
  assert.deepEqual(errors, [])
  await context.close()
  console.log('cross-window updates, retraction, simultaneous adds and stale edit safeguards passed')
  const offline = await browser.newPage({
    offline: true,
    locale: 'zh-CN',
    viewport: { width: 390, height: 840 },
    reducedMotion: 'reduce',
  })
  offline.setDefaultTimeout(7000)
  offline.on('pageerror', (e) => errors.push(e.message))
  const href = 'https://offline.invalid/Luma-Todo.html'
  const bytes = await readFile('release/Luma-Todo.html')
  const calls = []
  await offline.route('**/*', (r) => {
    if (r.request().url() === href)
      return r.fulfill({ contentType: 'text/html; charset=utf-8', body: bytes })
    calls.push(r.request().url())
    return r.abort()
  })
  await offline.goto(href)
  await click(offline, '文字添加任务')
  await click(offline, '手动填写')
  await offline.getByLabel('任务名称').fill('离线文件验证')
  await click(offline, '切换到个人清单')
  await offline.getByLabel('任务名称').press('Enter')
  await offline.locator('.sheet .task-row').waitFor()
  await offline.reload()
  await offline.locator('.sheet').getByText('离线文件验证', { exact: true }).waitFor()
  await click(offline, '完成「离线文件验证」')
  await click(offline, '已完成')
  await offline.locator('.sheet').getByText('离线文件验证', { exact: true }).waitFor()
  await offline.close()
  assert.deepEqual(errors, [])
  assert.deepEqual(calls, [])
  console.log('network-off, standalone HTML creation, reload and completion passed')
  const { p, issues } = await open(browser, 390, 844, base, { hasTouch: true, isMobile: true })
  await p.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get: () => {
        throw new DOMException('denied', 'SecurityError')
      },
    })
    Object.defineProperty(navigator, 'locks', {
      get: () => {
        throw new DOMException('denied', 'SecurityError')
      },
    })
    window.BroadcastChannel = class {
      constructor() {
        throw new DOMException('denied', 'SecurityError')
      }
    }
  })
  await p.reload()
  await p.locator('.question').waitFor()
  await click(p, '文字添加任务')
  await click(p, '手动填写')
  await p.getByLabel('任务名称').fill('本次打开有效')
  await click(p, '添加步骤')
  for (let i = 1; i <= 6; i++) {
    const el = p.locator('.plan-row input').nth(i - 1)
    await el.fill('步骤 ' + i)
    if (i < 6) await el.press('Enter')
  }
  await p.evaluate(() => {
    Object.defineProperty(visualViewport, 'height', { get: () => 425, configurable: true })
    visualViewport.dispatchEvent(new Event('resize'))
  })
  await ready(p)
  const foot = await p.locator('.dialog-foot').boundingBox()
  assert.ok(foot.y + foot.height <= 426)
  const active = await p.getByLabel('步骤 6', { exact: true }).boundingBox()
  assert.ok(active.y + active.height <= foot.y && active.y >= 0)
  await shot(p, 'keyboard')
  await p.locator('dialog [type="submit"]').click()
  await p
    .locator('.toast')
    .getByText(/本次打开有效/)
    .waitFor()
  await p.locator('.sheet .task-row').filter({ hasText: '本次打开有效' }).first().waitFor()
  assert.deepEqual(issues, [])
  console.log('simulated mobile keyboard and restricted storage warning passed')
  await p.close()
} finally {
  await browser.close()
}
