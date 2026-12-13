import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { unzipSync } from 'fflate'
import { gunzipSync } from 'node:zlib'

const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const root = 'release/'
const get = (name) => readFile(root + name)
const { version } = JSON.parse(await readFile('package.json', 'utf8'))
const pkg = 'luma-ui-' + version + '.tgz'
const sums = (await get('SHA256SUMS.txt')).toString().trim().split('\n')
const checked = new Set()
for (const row of sums) {
  const [digest, key] = row.split('  ')
  assert.match(key, /^[\w.-]+$/)
  assert.deepEqual(hash(await get(key)), digest, key)
  assert.deepEqual(hash(await readFile('site-dist/downloads/' + key)), digest, 'Hosted ' + key)
  checked.add(key)
}
assert.match(await readFile('site-dist/index.html', 'utf8'), /data-luma-release="/)
const bundle = unzipSync(await get('Luma-UI.zip'))
const source = unzipSync(await get('Luma-UI-Source.zip'))
for (const name of [
  'Luma-UI.html',
  'Luma-UI.pdf',
  pkg,
  'luma-design-kit.zip',
  'luma-assets.zip',
  'NOTICES.txt',
  'LICENSE.txt',
]) {
  assert.ok(checked.has(name), name)
  assert.equal(hash(bundle[name]), hash(await get(name)), name)
}
assert.ok(bundle['使用说明.md'])
const snapshot = JSON.parse(Buffer.from(source['scripts/design/fixtures.generated.json']).toString())
assert.equal(snapshot.components.length, 42)
assert.equal(snapshot.screens.length, 3)
assert.ok(
  source['scripts/book.mjs'] &&
    source['tests/release.mjs'] &&
    source['package-lock.json'] &&
    source['.prettierrc'],
)
for (const [key, bytes] of Object.entries(source)) {
  assert.doesNotMatch(key, /(^|\/)(?:node_modules|\.work|\.\.|\.env|site-dist|release|dist)(?:\/|$)/)
  assert.equal(hash(bundle['Source/' + key]), hash(bytes), key)
  assert.equal(hash(await readFile(key)), hash(bytes), 'Stale ' + key)
}
const pdf = Buffer.from(bundle['Luma-UI.pdf']).toString('latin1')
assert.match(pdf, /^%PDF-/)
assert.equal(pdf.match(/\/Type\s*\/Page\b/g)?.length, 13)
const html = Buffer.from(bundle['Luma-UI.html']).toString()
assert.ok(html.includes('window.__LUMA_FILES__='))
assert.ok(!html.includes('data-luma-release="'))
assert.ok(!html.includes('src="/src/main.tsx"'))
assert.match(gunzipSync(bundle[pkg]).subarray(0, 7).toString(), /^package/)
const design = unzipSync(bundle['luma-design-kit.zip'])
for (const screen of snapshot.screens)
  for (const prefix of ['', 'Dark/']) {
    assert.ok(design[prefix + 'Screens/' + screen.id + '.svg'])
  }
const sets = JSON.parse(Buffer.from(design['variants.json']).toString())
assert.equal(sets.length, 42)
assert.equal(
  sets.reduce((sum, value) => sum + value.variants.length, 0),
  320,
)
console.log(
  'Release verified:',
  sums.length,
  'checksums,',
  Object.keys(source).length,
  'project files,',
  Object.keys(bundle).length,
  'entries, 13 PDF pages.',
)
