import { getBrowser, open, base, shot, click } from './helpers.mjs'
const b = await getBrowser()
try {
  const { p, issues } = await open(b, 1440, 920)
  for (const [w, h] of [
    [1440, 920],
    [1200, 750],
    [1366, 768],
    [1920, 1080],
    [834, 1194],
    [744, 1010],
    [390, 844],
    [320, 661],
    [430, 932],
  ]) {
    await p.setViewportSize({ width: w, height: h })
    await shot(p, 'start-' + w)
  }
  console.log(issues)
} finally {
  await b.close()
}
