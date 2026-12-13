import { documentShell } from './src/package.mjs'
import { build } from 'esbuild'
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises'
import { basename } from 'node:path'
import { createHash } from 'node:crypto'

const src = '../luma-ui/'
const load = (p) => readFile(p, 'utf8')
const data = async (p, mime) => 'data:' + mime + ';base64,' + (await readFile(p)).toString('base64')
const mark = await data(src + 'src/mark.svg', 'image/svg+xml')
const artwork = {}
for (const file of (await readdir(src + 'src/art')).sort()) {
  artwork[file] = await data(src + 'src/art/' + file, file.endsWith('.mp3') ? 'audio/mpeg' : 'image/webp')
}
artwork['mark.svg'] = mark
const assets = {
  name: 'luma-embedded-assets',
  setup(b) {
    b.onLoad({ filter: /\.(webp|mp3|svg)(\?inline)?$/ }, ({ path }) => ({
      contents: 'export default window.__ART__[' + JSON.stringify(basename(path).split('?')[0]) + ']',
    }))
    b.onLoad({ filter: /\/lib\/overlays\.tsx$/ }, async ({ path }) => ({
      loader: 'tsx',
      contents: (await load(path)).replaceAll(
        'collisionPadding={',
        'collisionBoundary={document.querySelector(".duo .component-detail") || undefined} collisionPadding={',
      ),
    }))
    b.onLoad({ filter: /\/site\/utils\.ts$/ }, async ({ path }) => ({
      loader: 'ts',
      contents: (await load(path)).replace(
        /export function openComponent\(id: string\) \{[\s\S]*?\n\}/,
        "export function openComponent(id:string){window.dispatchEvent(new CustomEvent('luma:component',{detail:id}))}",
      ),
    }))
    b.onLoad({ filter: /\/site\/(Samples|ConsumerSamples)\.tsx$/ }, async ({ path }) => ({
      loader: 'tsx',
      contents: (await load(path))
        .replaceAll("location.href.split('#')[0]", "(window.__LUMA_URL__ || location.href.split('#')[0])")
        .replaceAll('#/scenes/travel', '#/components/ImageCard')
        .replaceAll('旅行示例链接', '图片卡片链接')
        .replaceAll('#/scenes/music/', '#/components/MusicPlayer/')
        .replace(
          'export function Sample({ id, settings }',
          'export function Sample({ id, settings, initialTrack = 0 }',
        )
        .replace('key={s.favorite}', "key={s.favorite+':'+initialTrack} defaultValue={initialTrack}"),
    }))
  },
}
async function pack(name) {
  const r = await build({
    entryPoints: ['src/' + name + '.tsx'],
    bundle: true,
    write: false,
    outdir: 'output',
    platform: 'browser',
    format: 'iife',
    target: ['safari16.4', 'chrome110', 'firefox115'],
    minify: true,
    legalComments: 'none',
    jsx: 'automatic',
    loader: { '.woff2': 'dataurl' },
    plugins: [assets],
    define: { 'process.env.NODE_ENV': '"production"' },
    logLevel: 'warning',
  })
  return {
    js: r.outputFiles.find((f) => f.path.endsWith('.js')).text,
    css: r.outputFiles.find((f) => f.path.endsWith('.css')).text,
  }
}
const [app, shell] = await Promise.all([pack('screen'), pack('host')])
const text = (s) => s.replace(/<\/script/gi, '<\\/script')
const credits = (await load(src + 'LICENSE')) + '\n' + (await load(src + 'dist/NOTICES.txt'))
const boot = 'window.__ART__=JSON.parse(document.getElementById("assets").textContent);' + text(shell.js)
const source = documentShell(
  mark,
  shell.css,
  text(credits.replaceAll('\r\n', '\n')),
  text(JSON.stringify(app)),
  JSON.stringify(artwork),
  boot,
)
await mkdir('output', { recursive: true })
await writeFile('output/Luma-Layouts.html', source)
console.log(
  'Standalone page',
  Buffer.byteLength(source),
  createHash('sha256').update(source).digest('hex'),
)
