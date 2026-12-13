import { build, transform } from 'esbuild'
import { writeFile } from 'node:fs/promises'
import { format } from 'prettier'
const out = await build({
  entryPoints: ['service/local.ts'],
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'esm',
  legalComments: 'none',
  write: false,
})
const plain = await transform(out.outputFiles[0].text, {
  loader: 'js',
  minifyWhitespace: true,
  target: 'node22',
  legalComments: 'none',
})
await writeFile(
  'release/luma.mjs',
  await format(plain.code, { parser: 'babel', semi: false, singleQuote: true, printWidth: 108 }),
)
