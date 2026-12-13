import { serve } from './preview.mjs'
import { existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

const port = Number(process.env.PORT ?? 4173)
if (!existsSync('dist/index.html')) {
  if (!process.env.npm_execpath) throw new Error('请先运行 npm run build')
  execFileSync(process.execPath, [process.env.npm_execpath, 'run', 'build'], { stdio: 'inherit' })
}
const app = await serve('dist', port)
console.log('Luma · ' + app.url)
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => app.close())
