import { getBrowser } from '../../luma-ui/tests/browser-utils.mjs'
export { getBrowser }
export const base = process.env.MY_LUMA_URL || 'http://127.0.0.1:4891/Luma-Layouts.html'
export const ready = async (p, n) => {
  await p.waitForFunction(
    (n) => {
      const frames = Array.from(document.querySelectorAll('iframe'))
      return (
        frames.length > 0 &&
        (!n || n === frames.length) &&
        frames.every((f) => f.contentDocument?.querySelector('.device-root'))
      )
    },
    n,
    { timeout: 11000 },
  )
  await Promise.all(p.frames().map((f) => f.evaluate(() => document.fonts.ready).catch(() => {})))
  await p.evaluate(
    () =>
      new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)))),
  )
}
export async function start(b, w = 1440, h = 950, route = '#/library/compare', opts = {}) {
  const p = await b.newPage({
    viewport: { width: w, height: h },
    locale: 'zh-CN',
    reducedMotion: 'reduce',
    ...opts,
  })
  const issues = []
  p.on('pageerror', (e) => {
    console.log('PAGE', e.message.slice(0, 320))
    issues.push(e.message)
  })
  p.on('console', (m) => {
    if (['error', 'warning'].includes(m.type()) && !m.text().includes('preloaded')) {
      console.log(m.type(), m.text().slice(0, 200))
      issues.push(m.text())
    }
  })
  p.on('response', (r) => {
    if (r.status() >= 400) issues.push(r.url().slice(0, 160))
  })
  p.setDefaultTimeout(13000)
  await p.goto(base + route, { timeout: 25000, waitUntil: 'domcontentloaded' })
  await ready(p, route.includes('compare') ? 3 : undefined)
  return { p, issues }
}
export const go = async (p, role) => {
  await p.getByRole('button', { name: role, exact: true }).first().click()
  await ready(p)
}
export const shot = async (p, file) =>
  p.screenshot({ path: '.checks/screens/' + file + '.png', animations: 'disabled' })
export const fshot = async (f, file) =>
  f
    .locator('.device-root')
    .screenshot({ path: '.checks/screens/' + file + '.png', animations: 'disabled' })
export const read = async (p) =>
  p.evaluate(() => ({
    frames: [...document.querySelectorAll('iframe')].map((f) => [
      f.title,
      f.contentWindow.innerWidth,
      f.contentWindow.innerHeight,
      f.contentDocument.documentElement.dataset.layout,
    ]),
    layout: [...document.querySelectorAll('.mast,.options,.studio-view')].map((n) => [
      n.className,
      n.clientWidth,
      n.scrollWidth,
      n.clientHeight,
      n.scrollHeight,
    ]),
  }))
