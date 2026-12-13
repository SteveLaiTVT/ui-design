import { preview } from 'vite'
import { resolve } from 'node:path'
import { access } from 'node:fs/promises'

export async function serve(folder = 'dist', port = 0) {
  const outDir = resolve(folder)
  await access(outDir)
  const options = { host: '127.0.0.1', port, strictPort: true }
  const server = await preview({
    configFile: false,
    envFile: false,
    publicDir: false,
    appType: 'mpa',
    build: { outDir },
    preview: options,
    logLevel: 'error',
  })
  const url = server.resolvedUrls.local[0]
  return { url, close: () => server.close() }
}
