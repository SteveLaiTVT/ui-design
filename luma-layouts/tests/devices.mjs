import { start, getBrowser, ready, read, go, shot } from './setup.mjs'
import { writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const browser = await getBrowser()
const results = [],
  problems = []
const dims = [
  [
    '手机',
    [
      [320, 700, 'compact'],
      [360, 800, 'compact'],
      [390, 844, 'compact'],
      [412, 915, 'compact'],
      [430, 932, 'compact'],
    ],
  ],
  [
    '折叠屏',
    [
      [344, 882, 'compact'],
      [360, 840, 'compact'],
      [672, 824, 'book'],
      [720, 840, 'book'],
      [768, 884, 'book'],
      [884, 768, 'book'],
      [840, 768, 'table'],
    ],
  ],
  [
    '平板',
    [
      [744, 1133, 'portrait'],
      [834, 1194, 'portrait'],
      [1024, 768, 'wide'],
      [1194, 834, 'wide'],
      [1280, 800, 'wide'],
      [1366, 1024, 'wide'],
    ],
  ],
]
try {
  const { p, issues } = await start(browser, 1440, 1024, '#/library/phone')
  const refresh = async () => {
    await ready(p, 1)
    await p.waitForTimeout(75)
  }
  const check = async (name) => {
    await refresh()
    const r = await p.evaluate(() => {
      const f = document.querySelector('iframe'),
        box = document.querySelector('.studio-view'),
        doc = f.contentDocument
      const over = []
      for (const e of doc.querySelectorAll(
        '.catalog-grid,.demo-fit,.demo-stage,.demo-card,.catalog-shell,.detail-scroll,.detail-title,.detail-intro,.detail-config,.tab-strip,.live-stage,.attr-group,.device-root,.paper-title,.paper-box,.paper-group,.contrast,.rule-list,.facts,.materials,.paper-colors,.paper-photos,.radius-samples,.surface-preview,.pin-list,.paper-group>.lu-btn,.motion-btn,.paper-first,.paper-second,.wire-holder,.paper-wide,.empty-pins,.pin-select',
      )) {
        if (e.clientWidth === 0) continue
        if (e.clientWidth + 2 < e.scrollWidth)
          over.push([
            e.closest('[data-sample]')?.dataset.sample,
            e.className,
            e.scrollWidth - e.clientWidth,
          ])
      }
      const num = doc.querySelectorAll('.demo-card,.catalog-row').length
      const l = doc.documentElement.dataset.layout
      const grid = doc.querySelector('.catalog-grid,.catalog-list'),
        cols = grid && getComputedStyle(grid).gridTemplateColumns.split(' ').length
      const guide = Array.from(doc.querySelectorAll('.grid-guide>div')).map((e) => e.children.length)
      const nav = doc.querySelector('.device-rail')
        ? 'rail'
        : doc.querySelector('.mobile-dock')
          ? 'dock'
          : 'hidden'
      const slider = doc.querySelector('.surface-preview .lu-slider-body')?.getBoundingClientRect().width
      if (slider !== undefined && slider < 110) over.push(['volume', slider])
      if (box.scrollWidth > box.clientWidth + 2)
        over.push(['canvas width', box.scrollWidth - box.clientWidth])
      if (box.scrollHeight > box.clientHeight + 3)
        over.push(['canvas height', box.scrollHeight - box.clientHeight])
      return {
        l,
        num,
        nav,
        cols,
        guide,
        frame: [f.contentWindow.innerWidth, f.contentWindow.innerHeight, l],
        over,
      }
    })
    results.push([name, r])
    if (r.over.length) problems.push([name, r.over])
    return r
  }
  for (const [family, presets] of dims) {
    await go(p, family)
    const sel = p.locator('.presets select')
    assert.equal(await sel.locator('option').count(), presets.length)
    for (const [idx, target] of presets.entries()) {
      await sel.selectOption({ index: idx })
      await refresh()
      const state = await check(family + idx)
      assert.deepEqual(state.frame, target)
      assert.equal(state.num, 42)
      assert.equal(state.nav, family === '平板' ? 'rail' : 'dock')
      await shot(p, 'device-' + family + '-' + idx)
    }
    const exact = p.getByLabel('输入宽度')
    const n = family === '手机' ? 377 : family === '折叠屏' ? 701 : 1091
    await exact.fill(String(n))
    await exact.press('Enter')
    await refresh()
    assert.equal((await read(p)).frames[0][1], n)
    await exact.press('ArrowUp')
    await refresh()
    assert.equal((await read(p)).frames[0][1], n + 1)
    await go(p, '布局网格')
    const d = await check(family + 'grid')
    assert.deepEqual(d.guide, family === '手机' ? [4] : family === '折叠屏' ? [4, 4] : [12])
    await go(p, '布局网格')
    await go(p, '专注预览')
    assert.equal(await p.locator('.options').count(), 0)
    await go(p, '退出专注预览')
    if (family !== '折叠屏') {
      await go(p, '旋转屏幕')
      await refresh()
      assert.equal((await read(p)).frames[0][2], n + 1)
      await shot(p, family + '-turn')
    }
  }
  for (const [name, choice] of [
    ['手机', 0],
    ['折叠屏', 2],
    ['折叠屏', 6],
    ['平板', 0],
    ['平板', 3],
  ]) {
    await go(p, name)
    await p.locator('.presets select').selectOption(String(choice))
    await refresh()
    await go(p, '设计基础')
    const f = p.frames()[1]
    for (let i = 0; i < 4; i++) {
      await f
        .locator('.local-tabs button')
        .nth(i)
        .evaluate((el) => el.click())
      await check(name + choice + '-' + i)
      if (i === 1 && ['折叠屏', '平板'].includes(name)) await shot(p, 'materials-' + name + choice)
    }
    await go(p, '布局规范')
    await check(name + choice + '-rules')
    await go(p, '我的收藏')
    await check(name + choice + '-empty')
    await go(p, '组件库')
    await check(name + choice + '-home')
  }
  for (const [width, height] of [
    [320, 640],
    [344, 882],
    [390, 844],
    [568, 320],
    [670, 365],
    [732, 344],
    [844, 390],
    [918, 410],
    [1024, 768],
    [1280, 720],
  ]) {
    await p.setViewportSize({ width, height })
    if (!(await p.locator('.live-preview').count())) await go(p, '本机宽度')
    await check('live-' + width)
    await shot(p, 'live-' + width)
    if (width === 390 || width === 320) {
      await go(p, '三端对比')
      await ready(p, 3)
      await p.waitForTimeout(150)
      await shot(p, 'stack-' + width)
      await go(p, '折叠屏')
      await go(p, '展开')
      await shot(p, 'open-' + width)
      await go(p, '原始大小')
      await shot(p, 'unscaled-' + width)
      await go(p, '适应画布')
    }
  }
  console.log(
    'Exact viewport, rotation, grid, count and posture',
    results.length,
    'measurements. Layout findings',
    JSON.stringify(problems).slice(0, 900),
  )
  assert.deepEqual(issues, [])
  assert.deepEqual(problems, [])
  await p.close()
} finally {
  await writeFile('.checks/devices.json', JSON.stringify({ results, problems }, null, 1))
  await browser.close()
}
