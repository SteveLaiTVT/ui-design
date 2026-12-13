import { start, getBrowser, shot, ready, read, go } from './setup.mjs'
import assert from 'node:assert/strict'
const b = await getBrowser()
try {
  const { p, issues } = await start(b, 1440, 950)
  const snap = async (n) => {
    await ready(p)
    await p.waitForTimeout(230)
    await shot(p, n)
  }
  await snap('compare')
  for (const n of ['设计基础', '布局规范', '我的收藏', '组件库']) {
    await go(p, n)
    await snap('compare-' + n)
  }
  await go(p, '折叠屏')
  await snap('book')
  await go(p, '悬停')
  await snap('table')
  await go(p, '外屏')
  await snap('folded')
  await go(p, '展开')
  await go(p, '平板')
  await snap('tablet')
  await go(p, '旋转屏幕')
  await snap('portrait')
  await go(p, '手机')
  await snap('phone')
  await go(p, '旋转屏幕')
  await snap('small-landscape')
  await go(p, '本机宽度')
  await snap('real')
  console.log(JSON.stringify(await read(p)))
  await p.close()
  const { p: m, issues: small } = await start(b, 390, 844, '')
  await shot(m, 'actual-mobile')
  await go(m, '折叠屏')
  await shot(m, 'fold-mobile')
  await go(m, '三端对比')
  await shot(m, 'compare-mobile')
  await m.close()
  assert.deepEqual(issues, [])
  assert.deepEqual(small, [])
} finally {
  await b.close()
}
