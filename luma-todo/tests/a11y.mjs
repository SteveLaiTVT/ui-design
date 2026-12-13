import { getBrowser, open, base, btn, click, shot, ready, delay } from './helpers.mjs'
import { readFile } from 'node:fs/promises'
const axe = await readFile(new URL(import.meta.resolve('axe-core/axe.min.js')), 'utf8')
const b = await getBrowser()
try {
  for (const [w, h, posture] of [
    [390, 844],
    [1440, 900],
    [720, 820, 'book'],
  ]) {
    const { p, issues } = await open(b, w, h)
    if (posture) {
      await p.addInitScript((v) => {
        window.__POSTURE__ = v
      }, posture)
      await p.reload()
      await p.waitForSelector('.second .needs-inline')
    }
    await p.addScriptTag({ content: axe })
    const run = async (label) => {
      const out = await p.evaluate(async () => {
        const results = await axe.run(document, {
          runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] },
        })
        return results.violations.map((x) => [
          x.id,
          x.impact,
          x.nodes.length,
          x.nodes
            .slice(0, 3)
            .map((n) => [
              n.target[0].toString().slice(-105),
              n.failureSummary?.split('\n').at(-1).slice(0, 150),
            ]),
        ])
      })
      console.log(w, label, JSON.stringify(out))
      if (out.length) process.exitCode = 1
    }
    await run('home')
    await p.locator('.question .other').first().click()
    await run('question')
    await click(p, '稍后再看')
    await p.locator('[data-task=briefing]').first().click()
    await run('task')
    if (!posture) await click(p, '关闭')
    await click(p, '文字添加任务')
    await run('capture-text')
    await click(p, '体验语音示例')
    await run('capture-voice')
    await click(p, '说好了')
    await p.locator('.capture-receipt').waitFor()
    await run('capture-receipt')
    await click(p, '撤销添加')
    await click(p, '文字添加任务')
    await click(p, '手动填写')
    await run('create')
    await click(p, '取消')
    if (w < 1020) await click(p, '打开侧栏')
    await click(p, '协作助手')
    await run('people')
    if (w < 1020) await click(p, '打开侧栏')
    await click(p, '外观设置')
    await run('appearance')
    await click(p, '深色')
    await click(p, '关闭')
    await click(p, '全部任务')
    await run('night')
    await p.close()
  }
} finally {
  await b.close()
}
