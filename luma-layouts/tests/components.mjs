import { start, getBrowser, ready, go, shot } from './setup.mjs'
import { writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const b = await getBrowser()
try {
  const { p, issues } = await start(b, 1440, 950)
  const ui = p.frames().find((f) => f.parentFrame() && f.name() === '') || p.frames()[2]
  const book = p.frames()[2]
  const ids = await book.locator('.catalog-row').evaluateAll((els) => els.map((e) => e.dataset.id))
  assert.equal(ids.length, 42)
  const select = async (type, value) => {
    await p.locator('.model[data-type=' + type + '] select').selectOption({ index: value })
    await ready(p)
  }
  const results = [],
    defects = []
  const snap = async (label) => {
    const report = await p.evaluate(() =>
      Array.from(document.querySelectorAll('iframe')).map((f) => {
        const doc = f.contentDocument
        const warnings = []
        const ok = doc.querySelector('.component-detail')?.dataset.id || ''
        const check = doc.querySelector('.detail-scroll')
        const summary = [
          doc.querySelectorAll('.attributes .attr-group').length,
          doc.querySelectorAll('.side-matrix .live-stage').length,
          doc.querySelectorAll('.detail-config pre').length,
          doc.querySelectorAll('.props-list>div').length,
        ]
        for (const e of doc.querySelectorAll(
          '.detail-title,.detail-scroll,.detail-intro,.detail-config,.tab-strip,.attr-group,.side-matrix,.live-stage,.live-stage>div,.live-stage>div>*:first-child,.props-list,.first-axis,.catalog-list,.catalog-top',
        )) {
          if (e.clientWidth < 1) continue
          if (
            e.scrollWidth > e.clientWidth + 3 &&
            !e.matches('pre,.lu-tabs,.lu-carousel,.lu-tabs-list,.lu-scroll-area')
          )
            warnings.push([e.className, e.getAttribute('data-example'), e.scrollWidth - e.clientWidth])
        }
        const sample = doc.querySelector('.detail-intro .live-stage')
        if (sample) {
          const edges = sample.getBoundingClientRect()
          const overs = Array.from(
            sample.querySelectorAll(
              'input,button,[role=switch],[role=button],[role=checkbox],[role=slider]',
            ),
          ).filter((e) => {
            const { left, right, width } = e.getBoundingClientRect()
            return (
              width > 3 &&
              e.getAttribute('tabindex') !== '-1' &&
              (left < edges.left - 1.5 || right > edges.right + 1.5) &&
              !e.closest('.lu-carousel, [hidden]')
            )
          })
          if (overs.length)
            warnings.push([
              'clipped',
              overs
                .map((e) => e.className + ' ' + e.textContent?.slice(0, 4))
                .join(', ')
                .slice(0, 85),
            ])
        }
        return { ok, summary, warnings, width: f.width }
      }),
    )
    results.push([label, report])
    for (const r of report) {
      if (!r.ok || r.ok !== label[1] || r.summary[label[2]] === 0 || r.warnings.length)
        defects.push([label, r])
    }
  }
  const done = async () =>
    p.evaluate(
      () =>
        new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)))),
    )
  const click = async (loc) => {
    await loc.evaluate((n) => n.click())
    await done()
  }
  const run = async (size, full) => {
    for (const id of ids) {
      await click(book.locator('.catalog-row[data-id=' + id + ']'))
      await p.waitForFunction(
        (id) =>
          [...document.querySelectorAll('iframe')].every(
            (f) => f.contentDocument.querySelector('.component-detail')?.dataset.id === id,
          ),
        id,
      )
      await snap([size, id, 0])
      if (full) {
        for (const i of [1, 2, 3]) {
          await click(book.locator('.tab-strip button').nth(i))
          await p.waitForFunction(
            (i) =>
              [...document.querySelectorAll('iframe')].every(
                (f) =>
                  f.contentDocument
                    .querySelectorAll('.tab-strip button')
                    [i]?.getAttribute('aria-pressed') === 'true',
              ),
            i,
          )
          await snap([size, id, i])
        }
      }
    }
  }
  await run('normal', true)
  await select('phone', 0)
  await select('book', 2)
  await select('tablet', 0)
  await run('small', false)
  await select('phone', 4)
  await select('book', 6)
  await select('tablet', 5)
  await run('table', false)
  await writeFile('.checks/components.json', JSON.stringify({ ids, results, issues, defects }, null, 2))
  console.log('samples', results.length * 3, 'defects', defects.length, 'issues', issues.length)
  console.log(
    'defects',
    Array.from(
      new Set(defects.map(([[size, id, tab], r]) => id + ' / ' + tab + ' ' + JSON.stringify(r.warnings))),
    )
      .join('\n')
      .slice(0, 1800),
  )
  await p.close()
  assert.deepEqual(issues, [])
  assert.deepEqual(defects, [])
} finally {
  await b.close()
}
