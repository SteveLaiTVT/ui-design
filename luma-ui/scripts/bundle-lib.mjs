import { readFile, writeFile, readdir } from 'node:fs/promises'
import { themeCSS, designTokens, tokenDocument } from '../dist/index.js'

const files = (await readdir('src/lib'))
  .filter((f) => f.endsWith('.css') && !f.endsWith('.generated.css'))
  .sort()
const sheets = await Promise.all(files.map((f) => readFile('src/lib/' + f, 'utf8')))
const cssFallback = themeCSS({}, ':root').replace('  color-scheme: light;\n', '')
await writeFile('src/lib/defaults.generated.css', cssFallback + '\n')
const rules = sheets.join('\n')
await writeFile('dist/styles.css', cssFallback + '\n' + rules)
const tokens = designTokens()
await writeFile('dist/tokens.json', JSON.stringify(tokens, null, 2) + '\n')

await writeFile('dist/luma.tokens.json', JSON.stringify(tokenDocument(), null, 2) + '\n')
