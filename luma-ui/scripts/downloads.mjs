import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, readFile, copyFile, access } from 'node:fs/promises'
import { collect, saveZip } from './files.mjs'
const target = 'public/downloads'
await mkdir(target, { recursive: true })
await mkdir('.work/pack', { recursive: true })
try {
  await access(target + '/luma-design-kit.zip')
} catch {
  const generate = (name) =>
    execFileSync(process.execPath, ['scripts/design/' + name + '.mjs'], { stdio: 'inherit' })
  if (!existsSync('scripts/design/fixtures.generated.json')) generate('gather')
  generate('svg')
  generate('pack')
}
const npm = process.env.npm_execpath
const argv = [
  'pack',
  '--workspaces=false',
  '--ignore-scripts',
  '--pack-destination',
  '.work/pack',
  '--json',
  '--silent',
]
const result = npm
  ? execFileSync(process.execPath, [npm, ...argv], { encoding: 'utf8' })
  : execFileSync('npm', argv, { encoding: 'utf8' })
const [file] = JSON.parse(result)
await copyFile('.work/pack/' + file.filename, target + '/luma-ui-' + file.version + '.tgz')
console.log('React tarball', file.entryCount + ' files,', file.size + ' bytes')
await saveZip(target + '/luma-assets.zip', {
  ...(await collect('src/art', 'luma/', (name) => /\.(?:webp|mp3)$/.test(name))),
  'Luma.svg': await readFile('src/mark.svg'),
  'README.md': await readFile('docs/assets.md'),
})
await copyFile('dist/NOTICES.txt', target + '/NOTICES.txt')
await copyFile('LICENSE', target + '/LICENSE.txt')
