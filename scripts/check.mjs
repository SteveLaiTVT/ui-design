import assert from 'node:assert/strict'
import { readFile, readdir, stat } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { gunzipSync } from 'node:zlib'
import { unzipSync, strFromU8 } from 'fflate'

const dir = 'dist/downloads/'
const hash = (data) => createHash('sha256').update(data).digest('hex')
const get = (file) => readFile(dir + file)
const sums = (await get('SHA256SUMS.txt')).toString().trim().split('\n')
const verified = new Set()
for (const row of sums) {
  const [digest, file] = row.split('  ')
  assert.match(file, /^[\w.-]+$/)
  assert.equal(hash(await get(file)), digest, file)
  assert(!verified.has(file))
  verified.add(file)
}
assert.deepEqual(verified, new Set((await readdir(dir)).filter((x) => x !== 'SHA256SUMS.txt')))
const unsafe =
  /(?:^|\/)(?:\.\.|\.env\b|\.git(?:\/|$)|\.luma-todo|node_modules|\.openai|\.checks?\b)|(?:\.sqlite(?:-\w+)?|\.db|\.log)$/i
function inspect(files) {
  for (const key in files) {
    assert.doesNotMatch(key, unsafe)
    assert(!key.startsWith('/') && !key.includes('\\'))
  }
}
const archive = unzipSync(await get('Luma-Design.zip'))
inspect(archive)
const urls = (html) =>
  [...html.matchAll(/\s(?:href|src)="([^"]+)"/g)]
    .map((m) => m[1])
    .filter((href) => !href.startsWith('#') && !href.startsWith('https://'))
const launch = strFromU8(archive['index.html'])
for (const link of urls(launch)) assert(archive[link], link)
const homepage = await readFile('dist/index.html', 'utf8')
for (const link of urls(homepage)) {
  assert.doesNotMatch(link, unsafe)
  assert((await stat('dist/' + link + (link.endsWith('/') ? 'index.html' : ''))).isFile())
}
for (const [route, file] of Object.entries({
  ui: 'Luma-UI.html',
  layouts: 'Luma-Layouts.html',
  todo: 'Luma-Todo.html',
  classic: 'Luma-Todo-Classic.html',
})) {
  assert.ok(urls(homepage).includes(route + '/'))
  assert.ok(urls(launch).includes(file))
  assert.equal(hash(archive[file]), hash(await get(file)), file)
  const html = await readFile('dist/' + route + '/index.html', 'utf8')
  const standalone = strFromU8(archive[file])
  for (const source of [html, standalone]) {
    assert.match(source, /<title>[^<]*Luma/i)
    assert.doesNotMatch(source, /window\.__SERVICE__=true|\/workspace\/|<script[^>]+src="https?:/i)
  }
  if (route === 'todo' || route === 'classic') {
    assert.ok(html.includes('new URL("../downloads/",location.href)'))
    const bundle = file.replace('.html', '.zip')
    const packed = unzipSync(await get(bundle))
    inspect(packed)
    assert.ok(packed['luma.mjs'] && packed['开始使用.txt'])
    assert.equal(hash(packed['Luma-Todo.html']), hash(archive[file]))
    assert.equal(hash(packed['luma.mjs']), hash(await readFile('luma-todo/release/luma.mjs')))
    assert.equal(hash(archive[bundle]), hash(await get(bundle)))
    for (const match of html.matchAll(/"(Luma-[\w-]+\.(?:html|zip))"/g))
      assert.ok(verified.has(match[1]), match[1])
  }
}
const edition = JSON.parse(await readFile('luma-ui/package.json', 'utf8')).version
const pkg = gunzipSync(await get('luma-ui-' + edition + '.tgz'))
assert.ok(
  pkg.includes('package/dist/index.js') &&
    pkg.includes('package/dist/styles.css') &&
    pkg.includes('package/dist/index.d.ts'),
)
for (const name of await readdir('dist/ui/downloads'))
  assert.equal(hash(await readFile('dist/ui/downloads/' + name)), hash(await get(name)))
const kit = unzipSync(await get('luma-design-kit.zip'))
inspect(kit)
const groups = JSON.parse(strFromU8(kit['variants.json']))
assert.equal(groups.length, 42)
assert.equal(groups.flatMap((g) => g.variants).length, 320)
assert.deepEqual(JSON.parse(strFromU8(kit['Figma/manifest.json'])).networkAccess.allowedDomains, ['none'])
if (verified.has('Luma-UI.pdf')) {
  assert.equal(hash(archive['Luma-UI.pdf']), hash(await get('Luma-UI.pdf')))
  assert.equal((await get('Luma-UI.pdf')).toString('latin1').match(/\/Type\s*\/Page\b/g)?.length, 13)
}
console.log(
  verified.size +
    ' verified downloads, 4 standalone pages, 2 MCP packages, 42 component sets and 320 variants.',
)
