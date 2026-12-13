import { getBrowser } from '../../luma-ui/tests/browser-utils.mjs'
export { getBrowser }
export const base = process.env.LUMA_TODO_URL || 'http://127.0.0.1:4942/Luma-Todo.html'
export const delay = (p, t = 130) => p.waitForTimeout(t)
export const ready = (p) =>
  p.evaluate(async () => {
    await document.fonts.ready
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())))
  })
export async function open(b, w = 1440, h = 970, href = base, settings = {}) {
  const p = await b.newPage({
    viewport: { width: w, height: h },
    locale: 'zh-CN',
    colorScheme: 'light',
    reducedMotion: 'reduce',
    ...settings,
  })
  const issues = []
  p.on('pageerror', (e) => {
    issues.push(e.message.slice(0, 250))
    console.log('page', e.message.slice(0, 180))
  })
  p.on('console', (m) => {
    if (['error', 'warning'].includes(m.type())) {
      issues.push(m.text().slice(0, 140))
      console.log(m.type(), m.text().slice(0, 140))
    }
  })
  p.setDefaultTimeout(11000)
  if (href.startsWith(base))
    await p.route('**/api/view*', (r) =>
      r.fulfill({ contentType: 'application/json', body: '{"mode":"offline"}' }),
    )
  await p.goto(href, { waitUntil: 'domcontentloaded' })
  await p.waitForSelector('.app,.preview-shell')
  await ready(p)
  await delay(p, 220)
  return { p, issues }
}
export const btn = (p, name) => p.getByRole('button', { name, exact: true }).first()
export const click = async (p, name) => {
  await btn(p, name).click()
  await ready(p)
}
export const shot = async (p, name, fullPage = false) => {
  await p.mouse.move(1, 1)
  await ready(p)
  await delay(p, 135)
  await p.screenshot({ path: '.check/screens/' + name + '.png', animations: 'disabled', fullPage })
}
