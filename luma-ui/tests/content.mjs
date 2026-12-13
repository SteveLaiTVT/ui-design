import assert from 'node:assert/strict'
import { getBrowser, start } from './browser-utils.mjs'
import { mkdir } from 'node:fs/promises'
const b = await getBrowser()
try {
  for (const width of [1440, 320]) {
    const {
      page: p,
      button,
      load,
      frame,
      errors,
      context,
    } = await start(b, width, 910, { hasTouch: width < 600 })
    await load()
    const dialog = p.getByRole('dialog')
    const sample = (id) => p.locator('[data-sample="' + id + '"]')
    const click = async (name, area) => button(name, area).click()
    const esc = async () => {
      await p.keyboard.press('Escape')
      await dialog.waitFor({ state: 'hidden' })
      await frame()
    }
    await sample('Alert').evaluate((n) =>
      window.scrollTo({ top: scrollY + n.getBoundingClientRect().top - 99 }),
    )
    await frame()
    if (process.env.REFERENCE === '1') {
      await mkdir('.work/screens', { recursive: true })
      await p.screenshot({ path: '.work/screens/consumers-' + width + '.png' })
    }
    await click('提醒', sample('Toast'))
    await sample('Toast').getByText('请先选择一张图片').waitFor()
    await click('关闭提示', sample('Toast'))
    await click('失败', sample('Toast'))
    await sample('Toast').getByRole('alert').waitFor()
    await click('移除照片', sample('Dialog'))
    await click('取消', dialog)
    await click('移除照片', sample('Dialog'))
    await click('移除照片', dialog)
    await click('恢复照片')
    assert(await sample('Dialog').getByRole('img').isVisible())
    await click('分享给朋友')
    const pending = p.waitForEvent('download')
    await click('保存封面图片', dialog)
    assert.equal((await pending).suggestedFilename(), '雪山牧场.webp')
    const favorite = 'Violet Hour 更多操作'
    await click(favorite)
    await p.getByRole('menuitem', { name: '加入喜欢' }).click()
    await sample('Menu').locator('.song-like').waitFor()
    await click(favorite)
    await p.getByRole('menuitem', { name: '移除' }).click()
    await click('恢复列表', sample('Menu'))
    await click('调整阅读偏好')
    await dialog.getByRole('slider').press('End')
    await dialog.getByRole('switch').press('Space')
    await esc()
    assert.deepEqual(
      await sample('Popover')
        .locator('p')
        .evaluate((n) => [n.style.fontSize, n.style.fontWeight]),
      ['21px', '650'],
    )
    await click('保存摘录')
    assert.equal(await button('移除摘录').getAttribute('aria-pressed'), 'true')
    assert.deepEqual(errors, [])
    console.log(width, '· actionable notices, confirm, undo, share, menu and reading preferences OK')
    await context.close()
  }
} finally {
  await b.close()
}
