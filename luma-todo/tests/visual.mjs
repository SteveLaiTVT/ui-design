import { getBrowser, open, btn, click, shot, ready, delay } from './helpers.mjs'
const b = await getBrowser()
try {
  for (const [w, h] of [
    [390, 844],
    [1440, 900],
    [1024, 768],
    [768, 1024],
    [320, 680],
    [1280, 720],
  ]) {
    const { p, issues } = await open(b, w, h)
    const snap = (label) => shot(p, label + '-' + w)
    await snap('home')
    if (w === 390 || w === 1440 || w === 768 || w === 320) {
      await p.locator('.question .other').first().click()
      await snap('question')
      await click(p, '稍后再看')
      await p.locator('[data-task=slides]').click()
      await snap('details')
      await click(p, '关闭')
      await click(p, '已完成')
      await snap('done')
      if (w < 730) await click(p, '打开侧栏')
      await click(p, '协作助手')
      await snap('people')
      await p.locator('[data-person=he]').click()
      await snap('agent')
      await click(p, '关闭')
      await click(p, '全部任务')
      await click(p, '文字添加任务')
      await click(p, '手动填写')
      await snap('editor')
      await p.getByLabel('任务名称').fill('准备季度运营复盘')
      await click(p, '说明')
      await p.getByLabel('任务说明').fill('回顾本季用户增长和各渠道的留存情况，附上数据来源。')
      await click(p, '添加步骤')
      await p.getByLabel('步骤 1', { exact: true }).fill('核对新增和活跃用户')
      await p.getByLabel('步骤 1', { exact: true }).press('Enter')
      await p.getByLabel('步骤 2', { exact: true }).fill('列出下季度行动建议')
      await p.getByLabel('由谁处理').selectOption('mo')
      await snap('compose')
      await click(p, '取消')
      if (w < 730) await click(p, '打开侧栏')
      await click(p, '示例空间')
      await snap('menu')
      await p.locator('.workspace-pop').getByText('外观设置').click()
      await click(p, '深色')
      await snap('settings')
      await click(p, '关闭')
      await snap('dark')
    }
    console.log(w, issues.length)
    await p.close()
  }
} finally {
  await b.close()
}
