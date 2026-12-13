import { build } from 'vite'
import react from '@vitejs/plugin-react'
import { readFile, mkdir, writeFile, readdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'

const pack = await readFile('public/downloads/luma-assets.zip')
const offsets = new Map()
for (const file of await readdir('src/art')) {
  if (!/\.(webp|mp3)$/.test(file)) continue
  const path = resolve('src/art', file)
  const bytes = await readFile(path)
  const start = pack.indexOf(bytes)
  assert(start >= 0, file + ' missing from asset package. Run npm run downloads first.')
  offsets.set(path, {
    start,
    end: start + bytes.length,
    mime: file.endsWith('.mp3') ? 'audio/mpeg' : 'image/webp',
  })
}
const included = new Set()
const embedded = {
  name: 'luma-embedded-media',
  enforce: 'pre',
  load(id) {
    const offset = offsets.get(resolve(id))
    if (!offset) return
    included.add(id)
    const { mime, start, end } = offset
    return (
      'export default "data:' + mime + ';base64,"+btoa(__lumaMediaBytes.slice(' + start + ',' + end + '))'
    )
  },
}
const builds = await build({
  configFile: false,
  plugins: [embedded, react()],
  base: './',
  publicDir: false,
  logLevel: 'error',
  build: {
    write: false,
    target: 'es2022',
    minify: 'esbuild',
    modulePreload: false,
    cssCodeSplit: false,
    assetsInlineLimit: Number.MAX_SAFE_INTEGER,
    rollupOptions: { input: 'src/main.tsx', output: { inlineDynamicImports: true } },
  },
})
assert.equal(included.size, offsets.size, 'Check artwork imports before generating the offline page.')
const { output } = Array.isArray(builds) ? builds[0] : builds
const chunks = output.filter((a) => a.type === 'chunk')
const sheets = output.filter((a) => a.fileName.endsWith('.css'))
assert.equal(chunks.length, 1)
assert.equal(sheets.length, 1)
assert.equal(output.filter((a) => a.type === 'asset' && !/\.(css|html)$/.test(a.fileName)).length, 0)
const files = {}
for (const name of ['luma-ui-1.0.0.tgz', 'luma-design-kit.zip', 'luma-assets.zip']) {
  files[name] = (await readFile('public/downloads/' + name)).toString('base64')
}
const js = [
  'window.__LUMA_FILES__=' + JSON.stringify(files) + ';',
  'let __lumaMediaBytes=atob(window.__LUMA_FILES__["luma-assets.zip"]);',
  chunks[0].code,
  '__lumaMediaBytes="";',
].join('\n')
const css = sheets[0].source
const preamble = (await readFile('LICENSE', 'utf8')) + '\n' + (await readFile('dist/NOTICES.txt', 'utf8'))
const script = (source, attrs) =>
  '<script ' + attrs + '>' + source.replace(/<\/script/gi, '<\\/script') + '</script>'
const icon = 'data:image/svg+xml;base64,' + (await readFile('src/mark.svg')).toString('base64')
const html = (await readFile('index.html', 'utf8'))
  .replace('./src/mark.svg', icon)
  .replace('</head>', () => '<style>' + css + '</style></head>')
  .replace(
    /<script\b[^>]+src="\/src\/main.tsx"[^>]*><\/script>/,
    () => script(preamble, 'type="text/plain" id="licenses"') + '\n' + script(js, 'type="module"'),
  )
assert(!html.includes('src="/src/main.tsx"'))
await mkdir('release', { recursive: true })
await writeFile('release/Luma-UI.html', html)
console.log('Standalone HTML:', (Buffer.byteLength(html) / 1048576).toFixed(2), 'MiB')
