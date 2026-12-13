import { start, getBrowser, ready, shot } from './setup.mjs'
import { writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
const data = await build({
  entryPoints: ['../luma-ui/scripts/design/variants.ts'],
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
  legalComments: 'none',
})
const { collections } = await import(
  'data:text/javascript;base64,' + Buffer.from(data.outputFiles[0].contents).toString('base64')
)
const variants = collections.flatMap((c) => c.variants)
const browser = await getBrowser()
const failures = []
try {
  const { p, issues } = await start(browser, 1340, 950)
  await p.locator('[data-type=phone] select').selectOption('0')
  await p.locator('[data-type=book] select').selectOption('2')
  await p.locator('[data-type=tablet] select').selectOption('0')
  await ready(p, 3)
  const cache = await p.evaluate(() => {
    globalThis.snapshots = [...document.querySelectorAll('iframe')].map((f) => {
      const node = f.contentWindow
      return {
        node,
        base: {
          ...node.__CONFIG__,
          device: { ...node.__CONFIG__.device, w: node.innerWidth, h: node.innerHeight },
        },
      }
    })
    return globalThis.snapshots.map((v) => v.base.device.w)
  })
  console.log('Baseline', cache.join(','), collections.length, variants.length)
  for (const [i, v] of variants.entries()) {
    const report = await p.evaluate(async (v) => {
      const states = globalThis.snapshots
      for (const { node, base } of states)
        node.postMessage(
          {
            luma: 'studio',
            kind: 'config',
            data: { ...base, component: v.id, designs: { [v.id]: v.settings }, inspect: 0 },
          },
          '*',
        )
      const done = () => new Promise((r) => requestAnimationFrame(() => r()))
      await done()
      await done()
      let tries = 0
      while (
        tries < 12 &&
        !states.every(({ node }) => node.document.querySelector('.component-detail')?.dataset.id === v.id)
      ) {
        await done()
        tries++
      }
      return states.flatMap(({ node }) => {
        const doc = node.document
        const pos = doc.querySelector('.detail-intro .live-stage')
        if (!pos || pos.dataset.example !== v.id || !pos.firstElementChild.childElementCount)
          return [[node.innerWidth, 'missing']]
        const r = pos.getBoundingClientRect()
        const out = []
        for (const el of pos.querySelectorAll(
          'button,input,a,[role=switch],[role=slider],[role=radio],[role=checkbox]',
        )) {
          const c = el.getBoundingClientRect()
          if (
            c.width <= 2 ||
            el.tabIndex < 0 ||
            el.closest('[inert],.lu-carousel,[aria-hidden=true],.lu-avatars')
          )
            continue
          if (c.left < r.left - 2 || c.right > r.right + 2)
            out.push([
              node.innerWidth,
              String(el.className).slice(0, 64),
              el.textContent.slice(0, 18),
              Math.round(Math.max(r.left - c.left, c.right - r.right)),
            ])
        }
        if (pos.scrollWidth > pos.clientWidth + 2)
          out.push([node.innerWidth, 'scroll', pos.scrollWidth - pos.clientWidth])
        return out
      })
    }, v)
    if (report.length) {
      if (failures.length < 8) await shot(p, 'matrix-' + v.id + '-' + i)
      failures.push([v.id, v.props, report])
    }
  }
  await writeFile('.checks/variants.json', JSON.stringify({ failures, issues }, null, 1))
  console.log(
    'Tested',
    variants.length * 3,
    'component states, bounds findings',
    failures.length,
    'other errors',
    issues.length,
  )
  console.log(JSON.stringify(failures.slice(0, 6)).slice(0, 850))
  assert.deepEqual(issues, [])
  assert.deepEqual(failures, [])
  await p.close()
} finally {
  await browser.close()
}
