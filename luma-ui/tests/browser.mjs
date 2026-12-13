import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { unzipSync, strFromU8 } from 'fflate'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { getBrowser, start } from './browser-utils.mjs'
import { components } from '../src/site/catalog.ts'
import { createTheme } from '../dist/index.js'
const browser = await getBrowser()
const problems = []
async function flow(name, run, width = 1440, height = 954, options = {}) {
  if (process.env.LUMA_FLOW && !name.match(new RegExp(process.env.LUMA_FLOW))) return
  const test = await start(browser, width, height, options)
  const { page: p, context, errors, button, frame } = test
  const sample = (id) => p.locator('[data-sample="' + id + '"]')
  const hit = (label, area) => button(label, area).click()
  const dialog = p.getByRole('dialog')
  const escape = async () => {
    await p.keyboard.press('Escape')
    await dialog.last().waitFor({ state: 'hidden' })
    await frame()
  }
  const pressed = async (target, yes = true) =>
    assert.equal(await target.getAttribute('aria-pressed'), String(yes))
  const download = async (target, name) => {
    const pending = p.waitForEvent('download', { timeout: 22000 })
    await target.click()
    const file = await pending
    assert.equal(file.suggestedFilename(), name)
    return readFile(await file.path())
  }
  const fits = async () => {
    await frame()
    assert(
      await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      'Horizontal page overflow',
    )
  }
  try {
    await run({ ...test, p, sample, hit, dialog, escape, pressed, download, fits })
    await fits()
    assert.deepEqual([...new Set(errors)], [])
    console.log('OK', name)
  } catch (e) {
    console.log(
      'FAIL',
      name,
      e.message.slice(0, 880),
      e.stack.split('\n').find((s) => s.includes('browser.mjs:')),
      errors.slice(0, 4),
    )
    await mkdir('.work/screens', { recursive: true })
    await p.screenshot({ path: '.work/screens/error-' + name + '.png' })
    problems.push(name)
  } finally {
    await context.close()
  }
}
try {
  await flow('gallery', async ({ load, p, button, hit, frame, sample, pressed, fits }) => {
    await load()
    assert.equal(await p.locator('article').count(), components.length)
    const filters = p.getByRole('group', { name: '按分类筛选' })
    for (const group of ['基础', '媒体', '输入与选择', '全部']) {
      await hit(group, filters)
      await pressed(button(group, filters))
      assert.equal(
        await p.locator('article').count(),
        components.filter((c) => group === '全部' || c.group === group).length,
      )
    }
    await hit('列表视图')
    assert.equal(await p.locator('.showcase-list button').count(), 42)
    await p.reload()
    await p.locator('.showcase-list').waitFor()
    await hit('网格视图')
    await hit('取消喜欢', sample('Button'))
    await pressed(button('喜欢', sample('Button')), false)
    await hit('喜欢', sample('Button'))
    await pressed(button('取消喜欢', sample('Button')))
    await hit('收藏景点')
    await pressed(button('取消收藏景点'))
    const control = sample('ControlPanel')
    const toggle = control.getByRole('switch', { name: '无线网络' })
    assert(await toggle.isChecked())
    await toggle.press('Space')
    assert(!(await toggle.isChecked()))
    const range = control.getByRole('slider', { name: '亮度' })
    await range.press('End')
    assert.equal(await range.inputValue(), '100')
    await hit('显示密码', sample('Input'))
    assert.equal(await sample('Input').getByLabel('示例密码').getAttribute('type'), 'text')
    await hit('隐藏密码', sample('Input'))
    await hit('下一张', sample('Carousel'))
    const photo = sample('Carousel').locator('.lu-slide[data-active=true] img')
    assert.equal(await photo.getAttribute('alt'), '暮光湖畔')
    await sample('Carousel').getByRole('region').press('ArrowLeft')
    assert.equal(await photo.getAttribute('alt'), '蔚蓝海湾')
    const pin = sample('PinInput').getByLabel('验证码')
    await pin.fill('2 41a58973')
    assert.equal(await pin.inputValue(), '241589')
    await pin.press('Home')
    await pin.press('ArrowRight')
    await pin.press('Shift+ArrowRight')
    await pin.press('9')
    assert.equal(await pin.inputValue(), '291589')
    await pin.evaluate((n) => {
      const text = new DataTransfer()
      text.setData('text/plain', '６３８ ０４１')
      n.dispatchEvent(
        new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: text }),
      )
    })
    assert.equal(await pin.inputValue(), '638041')
    await sample('Tabs').getByRole('tab').first().press('ArrowRight')
    await frame()
    assert.equal(await sample('Tabs').getByRole('tab', { selected: true }).innerText(), '关注')
    const date = sample('Calendar').locator('.lu-date-grid [tabindex="0"]')
    const before = await date.getAttribute('data-date')
    await date.press('ArrowRight')
    assert.notEqual(await date.getAttribute('data-date'), before)
    await date.press('Enter')
    await pressed(date)
    await date.press('PageDown')
    assert.notEqual((await date.getAttribute('data-date')).slice(0, 7), before.slice(0, 7))
    const tripDate = sample('DatePicker').locator('.lu-date-picker').last()
    await tripDate.click()
    await p.locator('.lu-popover [data-date="2027-03-15"]').click()
    await p.locator('.lu-popover').waitFor({ state: 'hidden' })
    await frame()
    assert.equal(await tripDate.getAttribute('aria-expanded'), 'false')
    await fits()
  })

  await flow(
    'inspector',
    async ({ load, p, hit, button, dialog, escape, pressed, download, context, frame }) => {
      await context.grantPermissions(['clipboard-read', 'clipboard-write'])
      await load()
      await p.keyboard.press('Control+k')
      const search = dialog.getByRole('combobox')
      await search.fill('no such component')
      await dialog.getByText('没有找到相关组件').waitFor()
      await search.fill('button')
      await search.press('ArrowDown')
      await search.press('ArrowUp')
      await search.press('Enter')
      await dialog.locator('[data-example=Button]').waitFor()
      const knobs = dialog.locator('.knobs')
      await hit('液态', knobs)
      await hit('大', knobs)
      await pressed(button('液态', knobs))
      assert.match(p.url(), /Button\?variant=liquid.*size=lg/)
      const live = dialog.locator('.inspect-layout .lu-btn').first()
      assert.equal(await live.getAttribute('data-size'), 'lg')
      await hit('添加', dialog.locator('.live-stage'))
      await button('已添加', dialog).waitFor()
      await dialog.getByRole('switch', { name: '带主题' }).press('Space')
      const downloaded = (await download(button('下载示例代码', dialog), 'ButtonExample.tsx')).toString()
      assert(downloaded.includes('LumaProvider') && downloaded.includes('variant="liquid"'))
      await hit('复制代码', dialog)
      await dialog.getByText('已复制', { exact: true }).waitFor()
      assert.equal(await p.evaluate(() => navigator.clipboard.readText()), downloaded)
      await hit('变体对比')
      assert.equal(await dialog.locator('.matrix-grid section').count(), 6)
      await hit('尺寸', dialog.locator('.matrix-axes'))
      assert.equal(await dialog.locator('.matrix-grid section').count(), 3)
      await hit('应用', dialog.locator('.matrix-grid section').first())
      assert.equal(await live.getAttribute('data-size'), 'sm')
      await hit('分享', knobs)
      await frame()
      assert.equal(await p.evaluate(() => navigator.clipboard.readText()), p.url())
      await hit('重置', knobs)
      assert.equal(new URL(p.url()).hash, '#/components/Button')
      await hit('属性说明')
      assert((await dialog.locator('.api-table tbody tr').count()) >= 4)
      await escape()
      await p.locator('[data-sample=Dialog] h2 button').click()
      await hit('打开对话框', dialog)
      await p.locator('.lu-dialog:not(.inspector)[data-state=open] .lu-close:focus').waitFor()
      await frame()
      assert.equal(await p.locator('[role=dialog]').count(), 2)
      await p.keyboard.press('Escape')
      await p.locator('.lu-dialog:not(.inspector)').waitFor({ state: 'detached' })
      await dialog.locator('.inspect-layout').waitFor()
      assert.equal(await p.locator('[role=dialog]').count(), 1)
      await escape()
      await p.locator('[data-sample=Dialog] h2 button:focus').waitFor()
    },
  )

  await flow('color', async ({ p, load, hit, button, dialog, escape, download, frame }) => {
    const posts = []
    p.on('request', (req) => {
      if (req.method() !== 'GET') posts.push(req.method())
    })
    await load()
    await hit('湖水蓝')
    const app = p.locator('.app')
    assert.equal(await app.evaluate((el) => el.style.getPropertyValue('--lu-seed')), '#347aff')
    await hit('主题设置')
    const hex = dialog.locator('.color-text')
    for (const [seed, mark] of [
      ['#ffffff', 'rgb(24, 24, 27)'],
      ['#000000', 'rgb(255, 255, 255)'],
    ]) {
      await hex.fill(seed)
      await frame()
      const selected = p.locator('.gallery-title .swatch.custom[aria-pressed="true"]')
      assert.equal(await selected.locator('svg').evaluate((el) => getComputedStyle(el).color), mark)
    }
    await hex.fill('#zzzzzz')
    await hex.press('Enter')
    await dialog.getByRole('alert').waitFor()
    await hex.fill('#345')
    await hex.press('Enter')
    await frame()
    assert.equal(await hex.inputValue(), '#334455')
    const upload = dialog.locator('input[type=file]')
    await upload.setInputFiles({
      name: 'text.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('not an image'),
    })
    await dialog.getByRole('alert').waitFor()
    const img = await sharp({ create: { width: 74, height: 40, channels: 4, background: '#ac1155' } })
      .png()
      .toBuffer()
    await upload.setInputFiles({ name: 'seed.png', mimeType: 'image/png', buffer: img })
    await dialog.locator('.picked').waitFor()
    const color = await hex.inputValue()
    assert.equal(color, '#AC1155')
    await dialog.locator('label').filter({ hasText: '深色' }).click()
    await dialog.locator('label').filter({ hasText: '圆润' }).click()
    for (const name of ['增强对比度', '降低透明度', '减少动态效果'])
      await dialog.getByRole('switch', { name }).press('Space')
    const css = await download(button('导出 CSS', dialog), 'luma-theme.css')
    assert.match(css.toString(), /color-scheme: dark;[\s\S]*--lu-seed: #ac1155;/)
    await hit('完成')
    await p.reload()
    await app.waitFor()
    assert.equal(await app.getAttribute('data-color-mode'), 'dark')
    assert.equal(await app.getAttribute('data-transparency'), 'reduced')
    assert.equal(await app.getAttribute('data-motion'), 'reduced')
    assert.equal(await app.getAttribute('data-contrast'), 'high')
    assert.equal(
      await p.locator('.lu-player').evaluate((n) => getComputedStyle(n).backdropFilter),
      'none',
    )
    await hit('下载资源')
    const json = JSON.parse(
      await download(dialog.getByText('设计令牌', { exact: true }), 'luma-tokens.json'),
    )
    assert.deepEqual(
      json.dark.colors,
      createTheme({ mode: 'dark', seed: color, contrast: 'high' }).colors,
    )
    assert.equal(json.light.radius, 'rounded')
    assert.equal(json.materials.dark.liquid.opacity, 1)
    const themed = await download(
      dialog.getByText('用当前主题导出设计包', { exact: true }),
      'luma-kit-ac1155.zip',
    )
    await mkdir('.work', { recursive: true })
    await writeFile('.work/themed-verified.zip', themed)
    const entries = unzipSync(themed)
    const file = (name) => strFromU8(entries[name])
    assert.equal(
      JSON.parse(file('luma.tokens.json')).color.light.primary.$value.hex,
      json.light.colors.primary,
    )
    assert.equal(JSON.parse(file('tokens.json')).light.colors.primary, json.light.colors.primary)
    assert(file('SVG/01-Button.svg').includes(json.light.colors.primary))
    assert(file('Dark/SVG/01-Button.svg').includes(json.dark.colors.primary))
    assert(!file('Figma/code.js').includes(img.toString('base64')))
    assert(!file('Dark/SVG/02-MusicPlayer.svg').includes('feColorMatrix'))
    assert(file('Screens/Travel.svg').includes(json.light.colors.primary))
    assert(file('Dark/Screens/Shop.svg').includes(json.dark.colors.primary))
    assert(!file('Screens/Music.svg').includes('feColorMatrix'))
    assert.equal(Object.keys(entries).filter((k) => k.endsWith('.svg')).length, 93)
    assert(file('Figma/code.js').includes('"seed":"#ac1155"'))
    assert.equal(Object.keys(json.palettes).length, 5)
    for (const name of ['luma-ui-1.0.0.tgz', 'luma-design-kit.zip', 'luma-assets.zip']) {
      const body = await download(dialog.locator('a[download="' + name + '"]'), name)
      assert(body.equals(await readFile('public/downloads/' + name)))
    }
    await escape()
    await hit('主题设置')
    await hit('重置', dialog)
    await hit('完成')
    assert.equal(await app.getAttribute('data-color-mode'), 'light')
    assert.deepEqual(posts, [])
  })

  await flow('audio', async ({ load, p, hit, pressed, button }) => {
    await load()
    const player = p.locator('.lu-player')
    const sound = player.locator('audio')
    await p.waitForFunction(() => document.querySelector('audio')?.readyState >= 1)
    assert.equal(Math.floor(await sound.evaluate((n) => n.currentTime)), 52)
    await hit('喜欢歌曲', player)
    await pressed(button('取消喜欢', player))
    await hit('播放', player)
    await p.waitForFunction(() => document.querySelector('audio')?.currentTime > 52.26)
    await hit('下一首', player)
    await p.waitForFunction(
      () =>
        document.querySelector('audio')?.currentTime > 0.18 &&
        document.querySelector('audio')?.currentTime < 5,
    )
    assert.equal(await sound.evaluate((n) => n.paused), false)
    await hit('暂停', player)
    await hit('下一首', player)
    assert.equal(await sound.evaluate((n) => n.paused), true)
    await player.getByRole('slider').press('End')
    await hit('播放', player)
    await sound.evaluate((el) => {
      el.currentTime = el.duration - 0.32
    })
    await p.waitForFunction(
      () => document.querySelector('.lu-player-copy strong')?.textContent === 'Violet Hour',
    )
    await p.waitForFunction(
      () =>
        document.querySelector('audio')?.currentTime > 0.18 &&
        document.querySelector('audio')?.currentTime < 5,
    )
    assert.equal(await sound.evaluate((n) => n.paused), false)
  })

  await flow('foundations', async ({ load, p, hit, button, pressed, download, frame }) => {
    await load('#/foundations')
    assert.equal(await p.locator('.ramps button').count(), 65)
    await hit('使用雪山牧场')
    await p.locator('.photo-bottom .swatches button[aria-pressed=true]').waitFor()
    await hit('表面材质')
    assert.equal(await p.locator('.material-cards article').count(), 6)
    await hit('条纹背景')
    await pressed(button('条纹背景'))
    const lens = p.locator('.lens-tile')
    const input = (name) => p.getByRole('slider', { name, exact: true })
    await input('背景模糊').press('Home')
    await input('边缘折射').press('End')
    await frame()
    assert.equal(await lens.locator('feDisplacementMap').getAttribute('scale'), '64')
    await p.waitForFunction(() =>
      document.querySelector('.lens-tile feImage')?.getAttribute('href')?.startsWith('data:image/'),
    )
    const on = await lens.screenshot()
    const sample = await download(button('下载示例代码'), 'LiquidSurface.tsx')
    assert.match(sample.toString(), /refraction=\{32\}/)
    await input('边缘折射').press('Home')
    await frame()
    assert.equal(await lens.locator('feImage').count(), 0)
    const off = await lens.screenshot()
    const [a, b] = await Promise.all([on, off].map((raw) => sharp(raw).removeAlpha().raw().toBuffer()))
    assert.equal(a.length, b.length)
    assert(
      a.filter((v, i) => Math.abs(v - b[i]) > 15).length > 400,
      'Lens should displace pixels in Chromium',
    )
    await hit('排版与布局')
    await p.getByLabel('输入文字试排').fill('光影与日常')
    assert((await p.getByText('光影与日常', { exact: true }).count()) > 2)
    await hit('动效')
    assert((await p.locator('.motion-lane').count()) >= 3)
  })

  await flow('scenes', async ({ load, p, hit, dialog, escape, button, download }) => {
    await load('#/scenes')
    for (const [name, id, text] of [
      ['旅行探索', 'Travel', '阿尔卑斯山'],
      ['音乐播放', 'Music', 'Violet Hour'],
      ['商品详情', 'Shop', 'Halo 无线头戴耳机'],
    ]) {
      const markup = (await download(button('下载' + name + '模板'), id + '-light.svg')).toString()
      assert(
        markup.includes(text) && markup.includes('width="375" height="812"') && markup.includes('<image'),
      )
    }
    await hit('湖水蓝')
    await hit('切换深色模式')
    const art = (await download(button('下载商品详情模板'), 'Shop-dark.svg')).toString()
    assert(art.includes(createTheme({ seed: '#347aff', mode: 'dark' }).colors.primary))
    await hit('切换浅色模式')
    const trip = p.getByRole('group', { name: '旅行体验' })
    await hit('查找目的地', trip)
    const input = dialog.getByRole('searchbox')
    await input.fill('测试没有的地方')
    await hit('查看全部', dialog)
    await input.fill('希腊')
    await input.press('Enter')
    await trip.locator('h3').filter({ hasText: '蔚蓝海岸' }).waitFor()
    await hit('增加', trip)
    await hit('加入行程', trip)
    await dialog.getByText('¥2,970').waitFor()
    await hit('保存行程', dialog)
    await hit('移除行程', dialog)
    await dialog.getByText('暂无行程').waitFor()
    await escape()
    await hit('打开播放列表')
    await dialog.getByText('Slow Tides', { exact: true }).click()
    const player = p.getByRole('group', { name: '音乐体验' })
    await player.locator('.lu-player-copy strong').getByText('Slow Tides').waitFor()
    await hit('喜欢歌曲', player)
    await hit('打开播放列表')
    await dialog.getByText(/已喜欢 1 首/).waitFor()
    await escape()
    const shop = p.getByRole('group', { name: '购物体验' })
    await hit('旅行套装', shop)
    await hit('增加', shop)
    await hit('加入购物袋')
    await hit('标准版', shop)
    await hit('加入购物袋')
    await hit('打开购物袋')
    await dialog.getByText('购物袋 · 4').waitFor()
    await hit('移除标准版', dialog)
    await button('去结算 · ¥1,998', dialog).waitFor()
    await hit('减少', dialog)
    await hit('去结算 · ¥999', dialog)
    assert.equal(await dialog.locator('.order-total strong').innerText(), '¥999')
    await hit('返回', dialog)
    await hit('去结算 · ¥999', dialog)
    await hit('提交模拟订单', dialog)
    await dialog.getByText('未发生实际交易').waitFor()
    await hit('继续逛逛')
    await hit('打开购物袋')
    await dialog.getByText('购物袋还是空的').waitFor()
  })

  for (const width of [320, 390, 768, 1024, 1280, 1920]) {
    await flow(
      'responsive-' + width,
      async ({ load, p, hit, dialog, fits, frame, escape }) => {
        await load()
        if (width < 616) {
          await hit('切换到列表视图')
          await fits()
          await hit('切换到网格视图')
        }
        const tiles = await p
          .locator('article')
          .evaluateAll((items) =>
            items.filter((item) => item.scrollWidth > item.clientWidth + 2).map((n) => n.dataset.sample),
          )
        assert.deepEqual(tiles, [])
        await hit('主题设置')
        await frame()
        assert(await dialog.evaluate((n) => n.scrollWidth <= n.clientWidth + 1))
        await escape()
        await fits()
        for (const route of ['#/foundations', '#/scenes/music/1', '#/guide']) {
          await load(route)
          await fits()
          if (route.includes('scenes') && width < 1021) {
            await p.locator('.lu-player-copy').getByText('Slow Tides', { exact: true }).waitFor()
            await p.locator('.mobile-scenarios label').filter({ hasText: '商品详情' }).click()
            await hit('立即购买')
            await dialog.getByText('确认订单').waitFor()
            await escape()
          }
          if (route.includes('foundations')) {
            for (const section of ['表面材质', '排版与布局', '动效']) {
              await hit(section)
              await fits()
            }
          }
        }
      },
      width,
      820,
      { hasTouch: width < 1024 },
    )
  }
} finally {
  await browser.close()
}
assert.deepEqual(problems, [])
