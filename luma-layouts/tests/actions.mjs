import { start, getBrowser, base, ready, go, shot } from './setup.mjs'
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
const b = await getBrowser()
const network = []
const file = async (page, locator, name) => {
  const dest = '.checks/' + name
  const [down] = await Promise.all([page.waitForEvent('download'), locator.click()])
  assert.equal(down.suggestedFilename(), name)
  await down.saveAs(dest)
  return readFile(dest, 'utf8')
}
const checksum = (s) => createHash('sha256').update(s).digest('hex')
const button = (p, name) => p.getByRole('button', { name, exact: true }).first()
const output = await readFile('output/Luma-Layouts.html', 'utf8')
try {
  const { p, issues } = await start(b, 1512, 960, '#/library/compare', { acceptDownloads: true })
  const frames = p.frames().slice(1)
  const [phone, book, tablet] = frames
  const wait = async (cond, expected) =>
    p.waitForFunction(
      ([cond, value]) =>
        [...document.querySelectorAll('iframe')].every((f) => {
          const el = f.contentDocument.querySelector(cond)
          return el && (value ? el.textContent.includes(value) : true)
        }),
      [cond, expected],
    )
  const save = async (screen, name) => {
    await ready(screen)
    await shot(screen, name)
  }
  const checkPins = async (n) =>
    p.waitForFunction((n) => JSON.parse(localStorage.getItem('luma.adaptive.pins.v1')).length === n, n)
  await button(book, '下一个组件').click()
  await wait('.component-detail[data-id=ControlPanel]')
  await book.locator('[data-id=Button].catalog-row').click()
  await wait('.component-detail[data-id=Button]')
  await button(phone, '收藏当前变体').click()
  await checkPins(1)
  const firstChoice = '.attributes .attr-group:first-child .choice-row [aria-pressed=true]'
  await wait(firstChoice, '实色')
  await button(tablet.locator('.attr-group').first(), '液态').click()
  await wait(firstChoice, '液态')
  await button(book, '收藏当前变体').click()
  await checkPins(2)
  await save(p, 'sync-button')
  await go(p, '我的收藏')
  await wait('.saved-row')
  assert.equal(await tablet.locator('.saved-row').count(), 2)
  await book.locator('.pin-select').nth(1).click()
  await wait(firstChoice, '实色')
  await button(phone, '下一个组件').click()
  await wait(firstChoice, '液态')
  await button(book, '对比').click()
  await wait('.side-matrix .live-stage')
  await save(p, 'sync-gallery')
  await book.locator('.side-matrix section header button').nth(2).click()
  await wait(firstChoice, '描边')
  await button(tablet, '代码').click()
  await wait('.detail-config code', 'outline')
  const code = await file(p, button(phone, '下载示例代码'), 'ButtonExample.tsx')
  assert.ok(code.includes('outline'))
  await button(book, '属性').click()
  await wait('.props-list')
  await go(p, '我的收藏')
  await button(phone, '移除第1项收藏').click()
  await checkPins(1)
  await button(phone, '撤销').click()
  await checkPins(2)
  await go(p, '组件库')
  await button(phone, '查找组件').click()
  const input = phone.getByRole('textbox', { name: '搜索组件' })
  await input.fill('毫无匹配项')
  await wait('.no-match')
  await input.fill('calendar')
  await wait('.catalog-row[data-id=Calendar]')
  await input.press('Enter')
  await wait('.component-detail[data-id=Calendar]')
  await button(phone, '返回组件库').click()
  await book.locator('.catalog-search input').fill('')
  await wait('.catalog-row[data-id=MusicPlayer],.demo-card[data-sample=MusicPlayer]')
  await book.locator('.catalog-filters button').first().click()
  await button(tablet, '列表视图').click()
  await button(tablet, '网格视图').click()
  await tablet
    .locator('.song-menu-sample a')
    .nth(1)
    .evaluate((a) => a.click())
  await wait('.component-detail[data-id=MusicPlayer]')
  await wait('.detail-intro .lu-player', 'Slow Tides')
  console.log(
    'Search, cross-device configuration, TSX, recording and restoring two variants, song links passed',
  )
  await go(p, '设计基础')
  await wait('.color-paper')
  await book.locator('.paper-photos button').nth(2).click()
  await p.waitForFunction(() =>
    [...document.querySelectorAll('iframe')].every(
      (f) => f.contentDocument.querySelector('.seed-copy')?.textContent.trim() !== '#7055FF',
    ),
  )
  const seeds = await Promise.all(frames.map((f) => f.locator('.seed-copy').textContent()))
  assert.ok(seeds.every((v) => v === seeds[0]))
  const tokens = JSON.parse(await file(p, button(tablet, '导出设计令牌'), 'Luma-Tokens.json'))
  assert.ok(JSON.stringify(tokens).length > 1000)
  for (const [i, name] of ['动态色彩', '表面材质', '文字间距', '动效'].entries()) {
    await phone.locator('.local-tabs button').nth(i).click()
    await wait('.local-tabs [aria-pressed=true]', name)
    await save(p, 'design-' + i)
  }
  await go(p, '布局规范')
  await wait('.layout-paper')
  const layout = JSON.parse(await file(p, button(book, '导出当前布局'), 'Layout-720x840.json'))
  assert.equal(layout.layout.gap, 18)
  await button(tablet, '叠加布局网格').click()
  await wait('.grid-guide')
  await save(p, 'sync-rule')
  await go(p, '布局网格')
  await go(p, '切换深色')
  await wait('html[data-appearance=dark]')
  await go(p, '主题设置')
  await button(p, '从海湾取色').click()
  await p.locator('.choices button').first().waitFor()
  await save(p, 'theme-dark')
  for (const n of ['降低透明度', '减少动效', '增强对比度'])
    await p.getByRole('switch', { name: n }).click()
  await button(p, '关闭').click()
  await go(p, '组件库')
  await save(p, 'dark-modes')
  await book.locator('[data-id=Button].catalog-row').click()
  await wait(firstChoice, '描边')
  await go(p, '保存与导出')
  const modal = p.locator('.panel-box')
  await save(p, 'save-panel')
  const exported = await file(p, modal.getByText('完整多端布局', { exact: true }), 'Luma-Layouts.html')
  const component = await file(
    p,
    modal.getByText('自适应组件库', { exact: true }),
    'Luma-Components.html',
  )
  const sizes = JSON.parse(
    await file(p, modal.getByText('布局参数', { exact: true }), 'Luma-layouts.json'),
  )
  assert.equal(sizes.devices.length, 3)
  assert.equal(sizes.theme.dark, true)
  assert.equal(sizes.theme.opaque, true)
  assert.equal(sizes.theme.still, true)
  assert.equal(sizes.theme.contrast, true)
  console.log(
    'All four reference tabs, extracted colors, JSON, theme, both HTML downloads passed.',
    seeds[0],
  )
  assert.equal(checksum(output), checksum(exported))
  console.log('Re-export byte match', checksum(exported))
  await button(p, '关闭').click()
  await p.reload({ waitUntil: 'domcontentloaded', timeout: 23000 })
  await ready(p, 3)
  await checkPins(2)
  await p.close()
  for (const [name, html] of [
    ['complete', exported],
    ['component', component],
  ]) {
    const q = await b.newPage({
      viewport: { width: 390, height: 844 },
      reducedMotion: 'reduce',
      locale: 'zh-CN',
      offline: true,
    })
    const href = 'https://offline.invalid/' + name + '.html'
    q.on('pageerror', (e) => issues.push(e.message))
    await q.route('**/*', (route) => {
      if (route.request().url() === href)
        return route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html })
      network.push(route.request().url().slice(0, 120))
      return route.abort()
    })
    await q.goto(href, { waitUntil: 'domcontentloaded' })
    if (name === 'complete') {
      await ready(q, 1)
      const lib = q.frames()[1]
      assert.equal(await lib.locator('.demo-card').count(), 42)
      await go(q, '三端对比')
      await ready(q, 3)
      await q.waitForTimeout(370)
      const top = await q.locator('.studio-view').evaluate((e) => e.scrollTop)
      assert.equal(top, 0)
      await save(q, 'offline-mobile')
      await q.setViewportSize({ width: 1440, height: 950 })
      await ready(q, 3)
      await save(q, 'offline-wide')
    } else {
      await q.waitForSelector('.component-detail[data-id=Button]')
      assert.equal(await q.locator(firstChoice).textContent(), '描边')
      assert.equal(await q.locator('iframe').count(), 0)
      assert.equal(await q.locator('html').getAttribute('data-appearance'), 'dark')
      await shot(q, 'export-button')
      await button(q, '返回组件库').click()
      await q.waitForSelector('.catalog-grid')
      assert.equal(await q.locator('.demo-card').count(), 42)
      await button(q, '我的收藏').click()
      assert.equal(await q.locator('.saved-row').count(), 2)
      await button(q, '组件库').click()
      for (const [w, h, view] of [
        [320, 700, 'compact'],
        [390, 844, 'compact'],
        [568, 320, 'compact'],
        [720, 840, 'portrait'],
        [834, 1194, 'portrait'],
        [1024, 768, 'wide'],
        [1194, 834, 'wide'],
      ]) {
        await q.setViewportSize({ width: w, height: h })
        await q.waitForSelector('html[data-layout=' + view + ']')
        await q.evaluate(() => document.fonts.ready)
        await shot(q, 'export-' + w)
      }
      const broken = await q.evaluate(async () => {
        await Promise.allSettled(Array.from(document.images).map((i) => i.decode()))
        return [...document.images].filter((img) => !img.naturalWidth).length
      })
      assert.equal(broken, 0)
      const media = q.locator('.demo-card[data-sample=MusicPlayer] audio')
      await media.evaluate(async (audio) => {
        audio.muted = true
        await audio.play()
      })
      await q.waitForFunction(
        () => document.querySelector('.demo-card[data-sample=MusicPlayer] audio').currentTime > 52.05,
      )
      await media.evaluate((audio) => audio.pause())
    }
    await q.close()
  }
  console.log(
    'Successful airplane-mode load, songs, images and variants at all tested sizes. Extra requests',
    network.length,
  )
  assert.deepEqual(network, [])
  assert.deepEqual(issues, [])
} finally {
  await writeFile('.checks/network.json', JSON.stringify(network))
  await b.close()
}
