import { build } from 'esbuild'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
const home = 'https://github.com/SteveLaiTVT/ui-design/releases/latest/download/'
for (const classic of [false, true]) {
  const bundle = await build({
    entryPoints: [classic ? 'classic/src/main.tsx' : 'src/main.tsx'],
    format: 'iife',
    loader: { '.woff2': 'dataurl' },
    jsx: 'automatic',
    define: { 'process.env.NODE_ENV': '"production"' },
    minify: true,
    legalComments: 'none',
    platform: 'browser',
    target: ['chrome110', 'safari16.4', 'firefox121'],
    write: false,
    bundle: true,
    outdir: '.check',
  })
  const take = (ext) => bundle.outputFiles.find((f) => f.path.endsWith(ext)).text
  const safe = (s) => s.replace(/<\/script/gi, '<\\/script')
  const load = (p) => readFile(p, 'utf8')
  const encode = async (p, type) => 'data:' + type + ';base64,' + (await readFile(p)).toString('base64')
  const assets = { mark: await encode('../luma-ui/src/mark.svg', 'image/svg+xml') }
  for (const key of classic ? ['team', 'icons', 'meadow'] : ['portraits', 'express'])
    assets[key] = await encode('assets/' + key + '.webp', 'image/webp')
  const header =
    '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content"><meta name="theme-color" content="#ffffff"><meta name="color-scheme" content="light dark"><title>Luma Todo · 任务总览</title><link rel="icon" href="' +
    assets.mark +
    '"><style id="style">' +
    take('.css') +
    '</style></head><body><div id="root"></div>'
  const credits = (await load('../luma-ui/LICENSE')) + '\n' + (await load('../luma-ui/dist/NOTICES.txt'))
  const output =
    (classic
      ? header.replace('任务总览', '经典版').replace('content="#ffffff"', 'content="#eaf6ff"')
      : header) +
    '<noscript>请在启用 JavaScript 的浏览器中打开 Luma Todo。<a href="https://github.com/SteveLaiTVT/ui-design/releases/latest">下载文件</a></noscript><script type="text/plain" id="licenses">' +
    safe(credits.replaceAll('\r\n', '\n')) +
    '</script><script type="application/json" id="assets">' +
    JSON.stringify(assets) +
    '</script><script id="bootstrap">window.__HOME__=' +
    JSON.stringify(home) +
    ';window.__ART__=JSON.parse(document.getElementById("assets").textContent)</script><script id="code">' +
    safe(take('.js')) +
    '</script></body></html>'
  await mkdir('release', { recursive: true })
  await writeFile(classic ? 'release/Luma-Todo-Classic.html' : 'release/Luma-Todo.html', output)
  console.log('HTML bytes', Buffer.byteLength(output))
}
