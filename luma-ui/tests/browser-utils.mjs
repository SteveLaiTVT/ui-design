import { existsSync } from 'node:fs'
import { chromium } from 'playwright'

export function getBrowser() {
  const local =
    process.env.LUMA_BROWSER || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
  return chromium.launch({
    executablePath: local,
    args: ['--disable-dev-shm-usage', '--disable-gpu', '--font-render-hinting=none'],
  })
}
export const baseUrl = process.env.LUMA_URL || 'http://127.0.0.1:3000/'
export const start = async (browser, width = 1440, height = 980, options = {}) => {
  const context = await browser.newContext({
    locale: 'zh-CN',
    viewport: { width, height },
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
    ...options,
  })
  const page = await context.newPage()
  page.setDefaultTimeout(7000)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning')
      errors.push(message.text().slice(0, 1000))
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url().slice(0, 150))
  })
  const load = async (href = '') => {
    await page.goto(baseUrl + href, { waitUntil: 'load' })
    await page.locator('.app main').waitFor()
    await page.evaluate(() => document.fonts.ready)
  }
  const button = (label, scope = page) => scope.getByRole('button', { name: label, exact: true })
  const frame = () =>
    page.evaluate(
      () =>
        new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)))),
    )
  return { context, page, button, errors, load, frame }
}
