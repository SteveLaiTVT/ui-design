import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { layout } from './layout.mjs'
import { sheets } from './sheets.ts'
const data = JSON.parse(await readFile('scripts/design/fixtures.generated.json', 'utf8'))
const dir = '.work/design/kit/'
const layouts = Object.fromEntries(data.components.map((c) => [c.id, layout(c)]))
const brand = await readFile('src/mark.svg', 'utf8')
for (const mode of ['light', 'dark']) {
  const files = sheets(data, brand, layouts, mode)
  for (const [key, contents] of Object.entries(files)) {
    await mkdir(dirname(dir + key), { recursive: true })
    await writeFile(dir + key, contents)
  }
  console.log('SVG sheets', mode, Object.keys(files).length - 1)
}
