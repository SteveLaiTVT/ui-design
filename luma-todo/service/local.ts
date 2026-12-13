import { createServer } from 'node:http'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'
import { dirname, resolve, join } from 'node:path'
import { homedir } from 'node:os'
import { mkdirSync, readFileSync, chmodSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { blank } from '../src/state'
import type { Board } from '../src/state'
import { schema, seed, select, update, readBoard } from './storage'
import type { Store } from './storage'
import { line } from './protocol'
import { respond, headers, csp, enable, json } from './api'

const args = process.argv.slice(2)
const script = fileURLToPath(import.meta.url)
const port = Number(process.env.LUMA_PORT || 4317)
const origin = 'http://127.0.0.1:' + port
const dir = resolve(process.env.LUMA_DATA_DIR || join(homedir(), '.luma-todo'))
const name = join(dir, 'board.sqlite')
const identity = args.includes('--as') ? args[args.indexOf('--as') + 1] : undefined
const cfg = {
  mcpServers: {
    'luma-todo': {
      command: process.execPath,
      args: [script, '--mcp', ...(identity ? ['--as', identity] : [])],
      ...(process.env.LUMA_DATA_DIR ? { env: { LUMA_DATA_DIR: dir } } : {}),
    },
  },
}
const config = JSON.stringify(cfg, null, 2)
async function dbStore() {
  const { DatabaseSync } = await import('node:sqlite')
  process.umask(0o077)
  mkdirSync(dir, { mode: 0o700, recursive: true })
  const db = new DatabaseSync(name)
  if (process.platform !== 'win32') chmodSync(name, 0o600)
  db.exec('PRAGMA busy_timeout=10000')
  db.exec(schema)
  db.prepare(seed).run(JSON.stringify(blank()))
  const read = db.prepare(select)
  const patch = db.prepare(update)
  const num = db.prepare('SELECT version FROM luma_board WHERE id=1')
  const store: Store = {
    async read() {
      return readBoard(read.get()!.data as string)
    },
    async write(before, board) {
      return patch.run(board.version, JSON.stringify(board), before).changes === 1
    },
  }
  return { store, close: () => db.close(), revision: () => Number(num.get()?.version) }
}
async function listen(store: Store, close: () => void) {
  if (!Number.isInteger(port) || port < 1024 || port > 65535)
    throw new Error('LUMA_PORT 需为 1024 到 65535 之间的端口号。')
  const authorization = process.env.LUMA_MCP_TOKEN || ''
  if (authorization && !/^[a-zA-Z0-9._~-]{32,256}$/.test(authorization))
    throw new Error('本机 HTTP MCP 令牌需由至少 32 位的安全随机字符组成。')
  const app = enable(readFileSync(join(dirname(script), 'Luma-Todo.html'), 'utf8'))
  const changeKey = randomBytes(32).toString('hex')
  const sendHeaders = {
    ...headers,
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Security-Policy': csp,
  }
  const runtime = {
    mode: 'local' as const,
    store,
    config,
    changeKey,
    authorization,
    url: authorization ? origin + '/mcp' : undefined,
  }
  const server = createServer(async (req, res) => {
    const reply = async (r: Response) => {
      res.writeHead(r.status, Object.fromEntries(r.headers))
      res.end(new Uint8Array(await r.arrayBuffer()))
    }
    try {
      if (
        req.headers.host !== '127.0.0.1:' + port ||
        !req.url?.startsWith('/') ||
        req.url.startsWith('//') ||
        req.url.includes('\\')
      )
        return await reply(json({ error: '请用终端显示的本机地址访问' }, 403))
      const u = new URL(req.url, origin)
      if (u.origin !== origin) return await reply(json({ error: '来源不正确' }, 403))
      if (
        (req.method === 'GET' || req.method === 'HEAD') &&
        ['/', '/Luma-Todo.html', '/index.html'].includes(u.pathname)
      ) {
        res.writeHead(200, sendHeaders)
        res.end(req.method === 'HEAD' ? undefined : app)
        return
      }
      if (
        !['/api/view', '/api/answer', '/api/task', ...(authorization ? ['/mcp'] : [])].includes(
          u.pathname,
        )
      )
        return await reply(json({ error: '无此资源' }, 404))
      if (!['GET', 'POST'].includes(req.method || ''))
        return await reply(json({ error: '不支持该请求' }, 405))
      const body: Buffer[] = []
      if (req.method === 'POST') {
        let length = 0
        for await (const chunk of req) {
          length += chunk.length
          if (length > 1024 * 1024) return await reply(json({ error: '请求过长' }, 413))
          body.push(chunk)
        }
      }
      const h = new Headers()
      for (const [k, v] of Object.entries(req.headers))
        if (v !== undefined) h.set(k, Array.isArray(v) ? v.join(',') : v)
      const request = new Request(u, {
        method: req.method,
        headers: h,
        body: req.method === 'POST' ? Buffer.concat(body).toString('utf8') : undefined,
      })
      await reply(await respond(request, runtime))
    } catch {
      if (!res.headersSent) await reply(json({ error: '请求没有完成' }, 500))
      else res.end()
    }
  })
  server.requestTimeout = 20000
  server.headersTimeout = 15000
  server.listen(port, '127.0.0.1')
  await once(server, 'listening')
  console.log(
    'Luma Todo\n\n  ' +
      origin +
      '/\n\n在「侧栏 → 接入助手」复制 MCP 配置。\n数据保存在 ' +
      name +
      '\n按 Ctrl+C 关闭页面服务。',
  )
  if (authorization) console.log('已启用带 Bearer 令牌的本机 MCP 端点 ' + origin + '/mcp')
  const stop = () => server.close(close)
  process.once('SIGINT', stop)
  process.once('SIGTERM', stop)
}
function updates(store: Store, revision: () => number) {
  const watched = new Map<string, string>()
  let timer: NodeJS.Timeout | undefined
  let version = -1
  function stamp(board: Board, uri: string) {
    if (uri === 'luma://board/people') return JSON.stringify(board.people)
    if (uri === 'luma://board/tasks') return String(board.version)
    const match = /^luma:\/\/board\/tasks\/([A-Za-z0-9_.-]{1,72})$/.exec(uri)
    return match ? board.tasks.find((t) => t.id === match[1])?.rev.toString() : undefined
  }
  const stop = () => {
    clearInterval(timer)
    timer = undefined
  }
  const check = async () => {
    try {
      if (process.stdout.writableNeedDrain || revision() === version) return
      const board = await store.read()
      for (const [uri, previous] of watched) {
        const now = stamp(board, uri)
        if (now && now !== previous) {
          watched.set(uri, now)
          process.stdout.write(
            JSON.stringify({
              jsonrpc: '2.0',
              method: 'notifications/resources/updated',
              params: { uri },
            }) + '\n',
          )
        }
      }
      version = board.version
    } catch {}
  }
  return {
    stop,
    async change(uri: string, listen: boolean) {
      if (!listen) {
        watched.delete(uri)
        if (!watched.size) stop()
        return true
      }
      if (watched.size >= 150 && !watched.has(uri)) return false
      const board = await store.read()
      const value = stamp(board, uri)
      if (value === undefined) return false
      watched.set(uri, value)
      if (!timer) {
        version = board.version
        timer = setInterval(check, 1250)
        timer.unref()
      }
      return true
    },
  }
}
async function run() {
  if (args.includes('--help') || args.includes('-h')) {
    console.log(
      'node luma.mjs           启动本机页面\nnode luma.mjs --config  打印本机 MCP 配置\nnode luma.mjs --mcp     启动标准输入输出 MCP 服务\n可选 --as <id> 只允许当前连接代表这个助手更新进度。',
    )
    return
  }
  if (
    args.includes('--as') &&
    (!identity || !/^[a-zA-Z0-9][\w.-]{0,71}$/.test(identity) || identity === 'user')
  )
    throw new Error('请提供有效的助手标识。')
  if (args.includes('--config')) {
    console.log(config)
    return
  }
  const { store, close, revision } = await dbStore()
  if (args.includes('--mcp')) {
    const subscription = updates(store, revision)
    try {
      const input = createInterface({ input: process.stdin, crlfDelay: Infinity, terminal: false })
      for await (const raw of input) {
        if (!raw.trim()) continue
        const out = await line(store, raw, identity, subscription)
        if (out && !process.stdout.write(JSON.stringify(out) + '\n')) await once(process.stdout, 'drain')
      }
    } finally {
      subscription.stop()
      close()
    }
  } else await listen(store, close)
}
run().catch((e) => {
  const code = e?.code
  console.error(
    code === 'EADDRINUSE'
      ? '端口已使用。若已启动 Luma，请打开 ' + origin + '/，或指定其他 LUMA_PORT。'
      : code === 'ERR_UNKNOWN_BUILTIN_MODULE'
        ? '请安装 Node.js 22.13 或更新版本。'
        : code === 'ENOENT'
          ? '未找到文件。请完整解压协作包，并保留同目录下的 Luma-Todo.html。'
          : String(e?.message || e),
  )
  process.exitCode = 1
})
