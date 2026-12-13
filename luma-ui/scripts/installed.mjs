import { existsSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { fileURLToPath } from 'node:url'
const base = fileURLToPath(new URL('../', import.meta.url))
export function installed(file) {
  const local = join(base, 'node_modules', file)
  if (existsSync(local)) return local
  return resolve(base, '../node_modules', file)
}
