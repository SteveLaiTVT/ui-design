import { readFile, readdir, writeFile } from 'node:fs/promises'
import { installed } from './installed.mjs'
const lock = JSON.parse(await readFile('package-lock.json', 'utf8'))
const entries = Object.entries(lock.packages).filter(
  ([folder, meta]) =>
    folder && (!meta.dev || folder === 'node_modules/fflate' || folder.includes('@fontsource-variable/')),
)
const groups = new Map()
for (const [dir, meta] of entries) {
  const target = installed(dir.slice('node_modules/'.length))
  const manifest = JSON.parse(await readFile(target + '/package.json', 'utf8'))
  if (manifest.version !== meta.version)
    throw new Error('Version mismatch for ' + dir + ' · update luma-ui/package-lock.json')
  const licenses = (await readdir(target)).filter((key) => /^(licen[sc]e|notice)(?:\.|$)/i.test(key))
  if (!licenses.length) throw new Error('Missing license for ' + dir)
  const content = (await Promise.all(licenses.map((file) => readFile(target + '/' + file, 'utf8'))))
    .join('\n')
    .trim()
  const row = dir.split('node_modules/').pop() + ' ' + meta.version + ' · ' + meta.license
  if (!groups.has(content)) groups.set(content, [])
  groups.get(content).push(row)
}
const text = [
  'Luma UI · Third-party notices',
  'Runtime packages, their dependencies, and showcase fonts are listed here.',
  '',
  ...[...groups.entries()].flatMap(([license, names]) => ['─'.repeat(68), ...names, '', license, '']),
].join('\n')
await writeFile('dist/NOTICES.txt', text)
console.log('Included', entries.length, 'license entries.')
