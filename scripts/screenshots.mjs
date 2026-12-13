import { serve } from './preview.mjs'
import { getBrowser } from '../luma-ui/tests/browser-utils.mjs'
import { mkdir } from 'node:fs/promises'
import sharp from 'sharp'
import assert from 'node:assert/strict'

const views = [
  ['ui', 'luma-ui/site-dist', '', '.app main', 1440, 960],
  ['layouts', 'luma-layouts/output', 'Luma-Layouts.html#/library/compare', 'iframe', 1440, 960],
  ['todo', 'luma-todo/release', 'Luma-Todo.html', '.app .question', 1440, 960],
  ['classic', 'luma-todo/release', 'Luma-Todo-Classic.html', '.app .question', 1440, 960],
  ['devices', 'luma-todo/release', 'Luma-Todo.html?preview=all', 'iframe', 1440, 960],
]
await mkdir('docs/images', { recursive: true })
const b = await getBrowser()
try {
  for (const [key, folder, path, selector, width, height] of views) {
    const srv = await serve(folder)
    const p = await b.newPage({
      viewport: { width, height },
      deviceScaleFactor: 1.5,
      locale: 'zh-CN',
      reducedMotion: 'reduce',
      colorScheme: 'light',
    })
    const failures = []
    p.on('pageerror', (e) => failures.push(e.message))
    p.on('response', (r) => {
      if (r.status() >= 400) failures.push(r.url().slice(0, 120))
    })
    try {
      await p.goto(srv.url + path, { waitUntil: 'load' })
      await p.waitForSelector(selector, { timeout: 16000 })
      if (selector === 'iframe')
        await p.waitForFunction(
          () =>
            document.querySelectorAll('iframe').length === 3 &&
            Array.from(document.querySelectorAll('iframe')).every((f) =>
              f.contentDocument?.querySelector('.device-root,.question'),
            ),
        )
      for (const frame of p.frames())
        await frame.evaluate(async () => {
          await document.fonts.ready
          await Promise.all(
            [...document.images]
              .filter((i) => i.getBoundingClientRect().top < innerHeight && i.src)
              .map((i) => i.decode().catch(() => {})),
          )
        })
      await p.mouse.move(1, 1)
      await p.waitForTimeout(450)
      assert.deepEqual(failures, [])
      const bytes = await p.screenshot({ animations: 'disabled' })
      await sharp(bytes)
        .webp({ quality: 93, effort: 5, smartSubsample: true })
        .toFile('docs/images/' + key + '.webp')
      console.log(key, await p.title())
    } finally {
      await p.close()
      await srv.close()
    }
  }
} finally {
  await b.close()
}
