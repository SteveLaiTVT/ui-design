import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { unzipSync } from 'fflate'
import assert from 'node:assert/strict'
import { saveZip } from '../../luma-ui/scripts/files.mjs'

const common = {
  'luma.mjs': await readFile('release/luma.mjs'),
  'LICENSE.txt': await readFile('../LICENSE'),
  'NOTICES.txt': await readFile('../luma-ui/dist/NOTICES.txt'),
}
for (const mode of ['', '-Classic']) {
  const name = 'Luma-Todo' + mode
  const files = {
    ...common,
    'Luma-Todo.html': await readFile('release/' + name + '.html'),
    '开始使用.txt': await readFile((mode ? 'classic/' : '') + '开始使用.txt'),
  }
  const path = 'release/' + name + '.zip'
  await saveZip(path, files)
  const contents = unzipSync(await readFile(path))
  const dest = '.check/' + (mode ? 'classic' : 'unpacked')
  await mkdir(dest, { recursive: true })
  for (const [key, bytes] of Object.entries(files)) {
    assert.ok(bytes.equals(contents[key]))
    await writeFile(dest + '/' + key, contents[key])
  }
}
