import { getBrowser, open, base, btn, click, shot, ready, delay } from './helpers.mjs'
import assert from 'node:assert/strict'
const b = await getBrowser()
try {
  for (const [w, h, posture] of [
    [720, 820, 'book'],
    [840, 780, 'table'],
    [672, 806, 'book'],
    [884, 1104, 'book'],
    [1030, 760, 'table'],
    [596, 674, 'book'],
    [378, 700, 'table'],
  ]) {
    const { p, issues } = await open(b, w, h)
    await p.addInitScript((v) => {
      window.__POSTURE__ = v
    }, posture)
    await p.reload()
    await p.waitForSelector('.second .needs-inline')
    const snap = async (label) => {
      await ready(p)
      if ([720, 840, 378, 596].includes(w)) await shot(p, label + '-' + w)
      const issues = await p.evaluate(() => {
        const nodes = document.querySelectorAll(
          '.browse,.second,.pop,.sheet,.modal,.modal-body,.task-row,.step-body,.detail-content,.detail-summary,.detail-work,.question,.agent,.modal-surface,.dock,.dock-tabs,.view-panel,.composer-tools,.option-copy,.app-header,.agent-view,.steps,.option',
        )
        const wide = Array.from(nodes)
          .filter((e) => e.scrollWidth > e.clientWidth + 2 && e.clientWidth > 0)
          .map((n) => [n.className, n.scrollWidth - n.clientWidth])
        const panel = document.querySelector('.modal')?.getBoundingClientRect()
        const crease = document.querySelector('.hinge')?.getBoundingClientRect()
        const overlap =
          panel &&
          crease &&
          panel.top < crease.bottom &&
          panel.bottom > crease.top &&
          panel.left < crease.right &&
          panel.right > crease.left
        return { wide, overlap }
      })
      if (issues.wide.length || issues.overlap) console.log(w, label, issues)
      assert.ok(!issues.overlap)
      assert.deepEqual(issues.wide, [])
    }
    await snap('home')
    await p.locator('.needs-inline').first().click()
    await snap('question')
    await click(p, '稍后再看')
    await p.locator('[data-task=briefing]').first().click()
    await snap('details')
    await click(p, '已完成')
    await snap('done')
    await click(p, '打开侧栏')
    await click(p, '协作助手')
    await p.locator('[data-person=he]').click()
    await snap('people')
    await click(p, '全部任务')
    await click(p, '文字添加任务')
    await click(p, '手动填写')
    await snap('editor')
    await click(p, '取消')
    await click(p, '打开侧栏')
    await click(p, '示例空间')
    await snap('menu')
    await p.locator('.workspace-pop').getByText('外观设置').click()
    await click(p, '深色')
    await snap('settings')
    await click(p, '关闭')
    await snap('dark')
    assert.deepEqual(issues, [])
    console.log(w, 'ok')
    await p.close()
  }
} finally {
  await b.close()
}
