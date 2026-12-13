import assert from 'node:assert/strict'
import { start, getBrowser, ready, read, go, shot } from './setup.mjs'
import { writeFile } from 'node:fs/promises'
const b = await getBrowser()
try {
  const { p, issues } = await start(b, 1440, 950)
  const data = []
  const report = async (tag, mode) => {
    const r = await p.evaluate(() => {
      const out = []
      for (const e of document.querySelectorAll(
        '.mast,.scene-picker,.options,.width-bar,.presets,.show-tools,.model-label,.mode-group,.model-name,.model-cap,.studio-view,.device-select',
      )) {
        if (e.getBoundingClientRect().width === 0) continue
        if (e.scrollWidth > e.clientWidth + 2) out.push([e.className, 'x', e.scrollWidth - e.clientWidth])
        if (e.scrollHeight > e.clientHeight + 3 && !e.matches('.studio-view'))
          out.push([e.className, 'y', e.scrollHeight - e.clientHeight])
      }
      const box = document.querySelector('.studio-view')
      if (box.scrollTop > 1) out.push(['initial-scroll', box.scrollTop])
      const content = Array.from(document.querySelectorAll('iframe')).flatMap((f) => {
        const doc = f.contentDocument
        if (!doc) return []
        const list = []
        for (const e of doc.querySelectorAll(
          '.catalog-top,.catalog-actions,.catalog-bar,.catalog-grid,.detail-title,.detail-scroll,.detail-intro,.detail-config,.catalog-shell,.tab-strip,.attr-group,.demo-card,.demo-stage,.demo-fit,.live-stage,.paper-title,.paper-group,.paper-first,.paper-second,.device-root,.paper-box,.card-stack,.pin-list,.paper-photos,.destinations',
        )) {
          if (e.clientWidth === 0) continue
          if (e.scrollWidth > e.clientWidth + 2)
            list.push([
              e.className,
              e.closest('[data-sample]')?.dataset.sample ||
                e.closest('[data-example]')?.dataset.example ||
                '',
              e.scrollWidth - e.clientWidth,
            ])
        }
        return list.length ? [[f.width, list]] : []
      })
      return { out, content, scroll: box.scrollHeight - box.clientHeight }
    })
    data.push({ tag, mode, ...r })
  }
  const sizes = [
    320, 344, 360, 370, 389, 390, 412, 430, 520, 576, 640, 690, 691, 705, 720, 744, 768, 800, 834, 900,
    960, 992, 1019, 1020, 1024, 1060, 1090, 1091, 1120, 1160, 1180, 1194, 1240, 1241, 1280, 1320, 1366,
    1390, 1391, 1440, 1536, 1680, 1920,
  ]
  for (const mode of ['三端对比', '折叠屏', '本机宽度']) {
    if (mode !== '三端对比') await go(p, mode)
    for (const w of sizes) {
      await p.setViewportSize({ width: w, height: w < 600 ? 844 : w < 1020 ? 985 : 920 })
      await ready(p)
      await p.waitForTimeout(60)
      await report(w, mode)
    }
  }
  for (const w of [580, 640, 680, 695, 730, 780, 810, 844, 915, 1024, 1280, 1366]) {
    await p.setViewportSize({ width: w, height: 360 })
    for (const mode of ['手机', '折叠屏', '本机宽度']) {
      await go(p, mode)
      await p.waitForTimeout(60)
      await report(w, mode + ' 横屏')
    }
  }
  await writeFile('.checks/sizing.json', JSON.stringify({ issues, data }, null, 1))
  console.log('observations', data.length, 'issues', issues.length)
  const unique = new Map()
  for (const { tag, mode, out, content } of data) {
    for (const item of [...out, ...content.flatMap((v) => v[1])]) {
      const k = [mode, item[0], item[1]].join('-')
      if (!unique.has(k)) unique.set(k, [])
      unique.get(k).push([tag, item[2]])
    }
  }
  for (const [key, values] of unique.entries())
    console.log(key, values[0], values[values.length - 1], values.length)
  assert.deepEqual(issues, [])
  assert.equal(unique.size, 0)
  await p.close()
} finally {
  await b.close()
}
