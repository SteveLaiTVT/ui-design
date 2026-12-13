import { installed } from '../installed.mjs'
import { build } from 'esbuild'
import { mkdir, readFile, writeFile, copyFile } from 'node:fs/promises'
import { layout } from './layout.mjs'
import { designTokens } from '../../dist/index.js'
import { saveZip, collect } from '../files.mjs'

const path = '.work/design/kit'
const spec = JSON.parse(await readFile('scripts/design/fixtures.generated.json', 'utf8'))
const { space, typography, light } = designTokens()
const dims = Object.fromEntries(Object.entries(space).map(([key, v]) => ['space/' + key, v]))
for (const [key, val] of Object.entries(light.variables)) {
  if (key.startsWith('--lu-radius-')) dims['radius/' + key.substring(12)] = Number.parseFloat(val)
}
const data = {
  KIT: spec,
  SHEETS: Object.fromEntries(spec.components.map((c) => [c.id, layout(c)])),
  WORDMARK: await readFile('src/mark.svg', 'utf8'),
  TYPOGRAPHY: typography,
  DIMENSIONS: dims,
}
const body = Object.entries(data)
  .map(([name, val]) => 'var ' + name + ' = ' + JSON.stringify(val) + ';\n')
  .join('')
const manifest = {
  name: 'Luma UI · 本地组件库',
  id: 'luma-ui-local-v1',
  api: '1.0.0',
  main: 'code.js',
  editorType: ['figma'],
  documentAccess: 'dynamic-page',
  networkAccess: { allowedDomains: ['none'] },
}
await mkdir(path + '/Figma', { recursive: true })
await build({
  entryPoints: ['scripts/design/plugin.ts'],
  format: 'iife',
  platform: 'neutral',
  bundle: true,
  target: 'es2017',
  minifyWhitespace: true,
  legalComments: 'none',
  banner: { js: body },
  outfile: path + '/Figma/code.js',
})
await writeFile(path + '/Figma/manifest.json', JSON.stringify(manifest, null, 2))
await copyFile('scripts/design/import.md', path + '/README.md')
await copyFile('dist/tokens.json', path + '/tokens.json')
await copyFile('dist/luma.tokens.json', path + '/luma.tokens.json')
await copyFile('src/mark.svg', path + '/Luma.svg')
await copyFile(installed('lucide-react/LICENSE'), path + '/Lucide-LICENSE.txt')
await copyFile('LICENSE', path + '/LICENSE.txt')
const index = spec.components.map((c) => ({
  name: c.id,
  label: c.title,
  category: c.group,
  usage: c.description,
  variants: c.variants.map((v) => v.props),
}))
await writeFile(path + '/variants.json', JSON.stringify(index, null, 2))
await saveZip('public/downloads/luma-design-kit.zip', await collect(path))
