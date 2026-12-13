import { Issue, userActions } from '../src/state'
import type { Input } from '../src/state'
import { commit } from './storage'
import type { Store } from './storage'
import { line, versions } from './protocol'

type Runtime = {
  store: Store
  mode: 'local'
  changeKey: string
  config?: string
  url?: string
  authorization?: string
}
export const headers = {
  'X-Content-Type-Options': 'nosniff',
  'Cache-Control': 'no-store',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'SAMEORIGIN',
  'Cross-Origin-Resource-Policy': 'same-origin',
}
export const csp =
  "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data: 'self'; font-src data:; connect-src 'self'; frame-src 'self'; frame-ancestors 'self'; base-uri 'none'; form-action 'none'"
export const json = (v: unknown, status = 200, extra: Record<string, string> = {}) =>
  Response.json(v, { status, headers: { ...headers, ...extra } })
const rejected = () => json({ error: '没有访问权限' }, 403)
const typeOk = (request: Request) =>
  request.headers.get('Content-Type')?.toLowerCase().split(';')[0].trim() === 'application/json'
const noBody = (status: number) => new Response(null, { status, headers })
export const enable = (html: string) =>
  html.replace('<script id="bootstrap">', '<script id="bootstrap">window.__SERVICE__=true;')
export async function respond(req: Request, runtime: Runtime) {
  const { store, mode, changeKey, config, url } = runtime
  const path = new URL(req.url)
  const origin = req.headers.get('Origin')
  if (origin && origin !== path.origin) return rejected()
  if (req.headers.get('Sec-Fetch-Site') === 'cross-site') return rejected()
  try {
    if (path.pathname === '/mcp') {
      if (runtime.authorization && req.headers.get('Authorization') !== 'Bearer ' + runtime.authorization)
        return json({ error: '需要本机访问令牌' }, 401, { 'WWW-Authenticate': 'Bearer' })
      if (req.method !== 'POST') return json({ error: '仅接受 POST' }, 405, { Allow: 'POST' })
      const version = req.headers.get('MCP-Protocol-Version')
      if (version && !versions.includes(version)) return json({ error: '不支持此协议版本' }, 400)
      if (!typeOk(req)) return json({ error: '需要 JSON' }, 415)
      const data = await line(store, await req.text())
      if (!data) return noBody(202)
      return json(data)
    }
    if (path.pathname === '/api/view' && req.method === 'GET') {
      const board = await store.read()
      if (
        path.searchParams.get('v') === String(board.version) &&
        (!req.headers.has('X-Luma-Key') || req.headers.get('X-Luma-Key') === changeKey)
      )
        return noBody(204)
      return json({ mode, board, config, url, changeKey })
    }
    if (['/api/answer', '/api/task'].includes(path.pathname) && req.method === 'POST') {
      if (!origin || !changeKey || req.headers.get('X-Luma-UI') !== changeKey || !typeOk(req))
        return rejected()
      const input = await req.text()
      if (input.length > 12000) return json({ error: '回复过长' }, 413)
      let values: Input
      try {
        values = JSON.parse(input)
      } catch {
        return json({ error: '回复格式不正确' }, 400)
      }
      if (!values || typeof values !== 'object' || Array.isArray(values))
        return json({ error: '回复格式不正确' }, 400)
      const op = path.pathname === '/api/answer' ? 'answer' : values.op
      if (typeof op !== 'string' || (path.pathname === '/api/task' && !userActions.some((x) => x === op)))
        return rejected()
      const board = await commit(store, { op, values }, true)
      return json({ board })
    }
    return json({ error: '找不到此页面' }, 404)
  } catch (e) {
    if (e instanceof Issue)
      return json(
        { error: e.message, code: e.code },
        e.code === 'CONFLICT' || e.code === 'NOT_FOUND' ? 409 : e.code === 'FORBIDDEN' ? 403 : 400,
      )
    return json({ error: '存储暂时不可用' }, 503)
  }
}
