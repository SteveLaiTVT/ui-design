import {installed} from '../scripts/installed.mjs'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { components, defaults } from '../src/site/catalog.ts'
import { snippet } from '../src/site/snippets.ts'
import { createTheme } from '../dist/index.js'
import assert from 'node:assert/strict'

const folder = '.work/snippets'
await rm(folder, { recursive: true, force: true })
await mkdir(folder, { recursive: true })
const count = new Set()
let modules = 0
for (const c of components) {
  assert(!count.has(c.id), 'Duplicate demo ' + c.id)
  count.add(c.id)
  const examples = [defaults(c)]
  for (const control of c.controls) {
    assert(
      control.values.some((option) => option.id === control.initial),
      'Default missing ' + c.id + '.' + control.name,
    )
    for (const option of control.values) {
      if (option.id !== control.initial) examples.push({ ...defaults(c), [control.name]: option.id })
    }
  }
  const options = [
    ...examples.map((settings, i) => snippet(c.id, settings, i % 2 ? createTheme() : undefined)),
    snippet(c.id, defaults(c), createTheme({ mode: 'dark' })),
  ]
  let index = 0
  for (const code of new Set(options)) {
    assert(!code.includes('undefined'), c.id + ' includes undefined')
    assert(code.includes('@luma-design/ui/styles.css'))
    await writeFile(folder + '/' + c.id + '-' + index + '.tsx', code)
    modules++
    index++
  }
}
await writeFile(
  folder + '/tsconfig.json',
  JSON.stringify({ extends: '../../tsconfig.json', include: ['*.tsx'] }),
)
execFileSync(
  'node',
  [installed('typescript/bin/tsc'), '-p', folder + '/tsconfig.json', '--pretty', 'false'],
  { stdio: 'inherit' },
)
console.log('Compiled ' + modules + ' TSX examples from ' + count.size + ' demos against the package.')
