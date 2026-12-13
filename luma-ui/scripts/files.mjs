import { readdir, readFile, mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { zipSync } from 'fflate'

export async function collect(root, prefix = '', allow = () => true) {
  const entries = {}
  for (const ent of await readdir(root, { withFileTypes: true })) {
    if (ent.name.startsWith('.') || ent.isSymbolicLink()) continue
    const key = prefix + ent.name
    const path = join(root, ent.name)
    if (!allow(key)) continue
    if (ent.isDirectory()) Object.assign(entries, await collect(path, key + '/', allow))
    else if (ent.isFile()) entries[key] = await readFile(path)
  }
  return entries
}
export async function saveZip(path, entries) {
  const contents = Object.fromEntries(
    Object.entries(entries)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([file, data]) => [
        file,
        [
          typeof data === 'string' ? Buffer.from(data) : data,
          {
            level: /\.(?:woff2|jpg|mp3|webp|tgz|zip|png)$/.test(file) ? 0 : 7,
            mtime: new Date('2026-01-02T12:00:00Z'),
          },
        ],
      ]),
  )
  const bytes = zipSync(contents)
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, bytes)
  console.log(path, Object.keys(entries).length + ' files', (bytes.length / 1048576).toFixed(2) + ' MiB')
}
