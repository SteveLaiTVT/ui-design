import assert from 'node:assert/strict'
import { start, getBrowser, ready, go } from './setup.mjs'
import { readFile, writeFile } from 'node:fs/promises'
const browser = await getBrowser()
const findings = []
const axe = await readFile(new URL(import.meta.resolve('axe-core/axe.min.js')), 'utf8')
try {
  const { p, issues } = await start(browser, 1440, 960)
  const scan = async (tag, frame) => {
    if (!(await frame.evaluate(() => !!window.axe))) await frame.addScriptTag({ content: axe })
    const list = await frame.evaluate(async () => {
      const r = await window.axe.run(document, {
        iframes: false,
        resultTypes: ['violations'],
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
      })
      return r.violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        hits: v.nodes.length,
        samples: v.nodes
          .slice(0, 5)
          .map((n) => [n.target.join(' ').slice(0, 135), n.failureSummary.slice(0, 230)]),
      }))
    })
    if (list.length) findings.push({ tag, list })
    console.log(tag, list.map((v) => v.id + ':' + v.hits).join(' '))
  }
  const [main, a, b, c] = p.frames()
  await scan('toolbar', main)
  await scan('mobile', a)
  await scan('fold', b)
  await scan('tablet', c)
  await b.locator('.catalog-row[data-id=Button]').click()
  await ready(p)
  await scan('detail', c)
  await go(p, '设计基础')
  await scan('foundation', a)
  await go(p, '布局规范')
  await scan('spec', c)
  await go(p, '我的收藏')
  await scan('pins', a)
  await go(p, '主题设置')
  await scan('theme', main)
  console.log('errors', issues.length)
  assert.deepEqual(issues, [])
  assert.deepEqual(findings, [])
  await p.close()
} finally {
  await writeFile('.checks/access.json', JSON.stringify(findings, null, 2))
  await browser.close()
}
