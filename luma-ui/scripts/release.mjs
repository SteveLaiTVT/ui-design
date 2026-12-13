import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { saveZip, collect } from './files.mjs'

const { version } = JSON.parse(await readFile('package.json', 'utf8'))
const packageName = 'luma-ui-' + version + '.tgz'
const kit = 'luma-design-kit.zip'
const files = [packageName, kit, 'luma-assets.zip', 'NOTICES.txt', 'LICENSE.txt']
const source = {}
const publicFiles = {}

await mkdir('release', { recursive: true })
await mkdir('site-dist/downloads', { recursive: true })

for (const path of ['src', 'scripts', 'tests', 'docs']) {
  Object.assign(source, await collect(path, path + '/'))
}
for (const name of [
  '.gitignore',
  '.prettierrc',
  '.prettierignore',
  'package.json',
  'package-lock.json',
  'README.md',
  'LICENSE',
  'THIRD_PARTY.md',
  'index.html',
  'tsconfig.json',
  'tsconfig.build.json',
  'vite.config.ts',
]) {
  source[name] = await readFile(name)
}
for (const name of files) {
  publicFiles[name] = await readFile('public/downloads/' + name)
  await writeFile('release/' + name, publicFiles[name])
}
await saveZip('release/Luma-UI-Source.zip', source)

const readable = ['Luma-UI.html', 'Luma-UI.pdf']
const handoff = {
  ...publicFiles,
  '使用说明.md': await readFile('docs/start.md'),
}
for (const name of readable) handoff[name] = await readFile('release/' + name)
for (const [name, contents] of Object.entries(source)) handoff['Source/' + name] = contents
await saveZip('release/Luma-UI.zip', handoff)

const finished = [...readable, 'Luma-UI-Source.zip', 'Luma-UI.zip']
const lines = []
for (const name of [...finished, ...files].sort()) {
  const bytes = await readFile('release/' + name)
  lines.push(createHash('sha256').update(bytes).digest('hex') + '  ' + name)
  await copyFile('release/' + name, 'site-dist/downloads/' + name)
}
await writeFile('release/SHA256SUMS.txt', lines.join('\n') + '\n')
await copyFile('release/SHA256SUMS.txt', 'site-dist/downloads/SHA256SUMS.txt')

const indexPath = 'site-dist/index.html'
const index = await readFile(indexPath, 'utf8')
assert(index.includes('<html '))
const released = index
  .replace(/ data-luma-release="[^"]*"/, '')
  .replace('<html ', '<html data-luma-release="' + version + '" ')
await writeFile(indexPath, released)
console.log('Ready: release/Luma-UI.zip')
