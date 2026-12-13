import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { getBrowser, start } from './browser-utils.mjs'

export async function checkInstalled(cwd, version) {
  const result = await build({
    absWorkingDir: cwd,
    stdin: {
      resolveDir: cwd,
      loader: 'tsx',
      contents: [
        'import { createRoot } from "react-dom/client"',
        'import { Example } from "./demo"',
        'createRoot(document.getElementById("root")).render(<Example/>)',
      ].join('\n'),
    },
    jsx: 'automatic',
    bundle: true,
    outdir: 'build',
    write: false,
    define: { 'process.env.NODE_ENV': '"development"' },
  })
  const browser = await getBrowser()
  try {
    const { page: p, button, frame, errors } = await start(browser, 375, 780, { colorScheme: 'light' })
    await p.setContent(
      '<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><title>Example</title><body><main id="root"></main></body></html>',
    )
    const css = result.outputFiles.find((f) => f.path.endsWith('.css'))
    const js = result.outputFiles.find((f) => f.path.endsWith('.js'))
    await p.addStyleTag({ content: css.text })
    await p.addScriptTag({ content: js.text })
    await button('添加').waitFor()
    await frame()
    assert.equal(await button('添加').evaluate((el) => el.offsetHeight), 50)
    const voice = p.getByRole('slider', { name: '音量' })
    await voice.press('ArrowRight')
    assert.equal(await voice.inputValue(), '24')
    await p.emulateMedia({ colorScheme: 'dark' })
    await p.locator('#root > .lu-theme[data-color-mode="dark"]').waitFor()
    const field = p.locator('.lu-date-picker')
    await field.click()
    const layer = p.locator('.lu-popover[data-color-mode="dark"]')
    await layer.locator('button[data-date="2028-02-27"]').click()
    await layer.waitFor({ state: 'hidden' })
    assert.equal(await field.innerText(), '2028 / 02 / 27')
    await frame()
    assert(await field.evaluate((el) => document.activeElement === el))
    assert.deepEqual(errors, [])
    console.log('React ' + version + ' · media preference, range, portal colors, selection and focus OK')
  } finally {
    await browser.close()
  }
}
