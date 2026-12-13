import { Issue, brief, getTask } from '../src/state'
import type { Input } from '../src/state'
import type { Store } from './storage'
import { toolset, instructions, callService, detail } from './tools'

export type Subscriptions = { change: (uri: string, listen: boolean) => Promise<boolean> }
type RequestId = number | string | null
export const versions = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05']
export function failure(id: RequestId, code: number, message: string) {
  return { jsonrpc: '2.0', id, error: { code, message } }
}
function object(x: unknown): x is Input {
  return !!x && typeof x === 'object' && !Array.isArray(x)
}
function result(id: RequestId, data: unknown) {
  return { jsonrpc: '2.0', id, result: data }
}
const resources = [
  {
    uri: 'luma://board/people',
    name: '协作助手',
    description: '参与维护的助手和分工',
    mimeType: 'application/json',
  },
  {
    uri: 'luma://board/tasks',
    name: '任务进展',
    description: '全部任务摘要和步骤数',
    mimeType: 'application/json',
  },
]
export async function message(store: Store, body: unknown, bind?: string, subscription?: Subscriptions) {
  if (!object(body) || body.jsonrpc !== '2.0') return failure(null, -32600, 'Invalid Request')
  if (!('method' in body) && ('result' in body || 'error' in body)) return null
  if (typeof body.method !== 'string') return failure(null, -32600, 'Invalid Request')
  if (!('id' in body)) return null
  const id = body.id
  if (typeof id !== 'string' && !(typeof id === 'number' && Number.isSafeInteger(id)))
    return failure(null, -32600, 'Invalid Request')
  const method = body.method
  const args = body.params === undefined ? {} : body.params
  if (!object(args)) return failure(id, -32602, 'Invalid params')
  try {
    if (method === 'initialize') {
      if (typeof args.protocolVersion !== 'string') return failure(id, -32602, 'protocolVersion required')
      return result(id, {
        protocolVersion: versions.includes(args.protocolVersion) ? args.protocolVersion : versions[0],
        capabilities: {
          tools: { listChanged: false },
          resources: { subscribe: !!subscription, listChanged: false },
        },
        serverInfo: { name: 'luma-todo', title: 'Luma Todo', version: '2.0.0' },
        instructions: instructions + (bind ? ' 这个连接只允许以 ' + bind + ' 身份写入。' : ''),
      })
    }
    if (method === 'ping') return result(id, {})
    if (method === 'tools/list') return result(id, { tools: toolset })
    if (method === 'tools/call') {
      const name = args.name
      if (typeof name !== 'string' || !toolset.some((t) => t.name === name))
        return failure(id, -32602, 'Unknown tool')
      try {
        const out = await callService(
          store,
          name,
          args.arguments === undefined ? {} : args.arguments,
          bind,
        )
        return result(id, {
          content: [{ type: 'text', text: JSON.stringify(out) }],
          structuredContent: out,
          isError: false,
        })
      } catch (err) {
        const issue = err instanceof Issue ? err : new Issue('STORAGE', '暂时无法保存或读取任务')
        const out = {
          code: issue.code,
          error: issue.message,
          ...(issue.code === 'CONFLICT'
            ? { next: '读取 task_get，按目标步骤的最新 rev 决定下一步。' }
            : {}),
        }
        return result(id, { content: [{ type: 'text', text: JSON.stringify(out) }], isError: true })
      }
    }
    if (subscription && (method === 'resources/subscribe' || method === 'resources/unsubscribe')) {
      if (typeof args.uri !== 'string') return failure(id, -32602, 'uri required')
      if (!(await subscription.change(args.uri, method === 'resources/subscribe')))
        return failure(id, -32002, 'Resource not found')
      return result(id, {})
    }
    if (method === 'resources/list') return result(id, { resources })
    if (method === 'resources/templates/list')
      return result(id, {
        resourceTemplates: [
          {
            uriTemplate: 'luma://board/tasks/{task}',
            name: '任务详情',
            description: '指定任务的步骤和交接记录',
            mimeType: 'application/json',
          },
        ],
      })
    if (method === 'resources/read') {
      const uri = args.uri
      if (typeof uri !== 'string') return failure(id, -32602, 'uri required')
      const b = await store.read()
      const match = /^luma:\/\/board\/tasks\/([A-Za-z0-9_.-]{1,72})$/.exec(uri)
      const value =
        uri === resources[0].uri
          ? b.people
          : uri === resources[1].uri
            ? b.tasks.map(brief)
            : match
              ? detail(getTask(b, match[1]))
              : null
      if (!value) return failure(id, -32002, 'Resource not found')
      return result(id, {
        contents: [{ uri, mimeType: 'application/json', text: JSON.stringify(value) }],
      })
    }
    return failure(id, -32601, 'Method not found')
  } catch (err) {
    if (err instanceof Issue && err.code === 'NOT_FOUND') return failure(id, -32002, 'Resource not found')
    return failure(id, -32603, 'Internal error')
  }
}
export async function line(store: Store, input: string, bind?: string, subscription?: Subscriptions) {
  if (input.length > 1024 * 1024) return failure(null, -32600, 'Request too large')
  let data: unknown
  try {
    data = JSON.parse(input)
  } catch {
    return failure(null, -32700, 'Parse error')
  }
  return message(store, data, bind, subscription)
}
