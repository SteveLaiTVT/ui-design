import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { resolve, join } from 'node:path'
import { once } from 'node:events'
import assert from 'node:assert/strict'
const N = 12
const dir = await mkdtemp(join(tmpdir(), 'luma-many-'))
const script = resolve(process.env.PACKED || 'release', 'luma.mjs')
const clients = []
const env = { ...process.env, LUMA_DATA_DIR: dir }
const list = Array.from({ length: N }, (_, i) => 'member' + (i + 1))
async function connect(agent) {
  const child = spawn(process.execPath, [script, '--mcp', '--as', agent], {
    env,
    stdio: ['pipe', 'pipe', 'ignore'],
  })
  clients.push(child)
  const responses = createInterface({ input: child.stdout })
  let id = 0
  const request = async (method, params) => {
    const msg = once(responses, 'line')
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: ++id, method, params }) + '\n')
    const body = JSON.parse((await msg)[0])
    assert.equal(body.id, id)
    assert.ok(!body.error, body.error?.message)
    return body.result
  }
  await request('initialize', {
    protocolVersion: '2025-06-18',
    capabilities: {},
    clientInfo: { name: agent, version: '1' },
  })
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n')
  const tool = async (name, args = {}, expected = '') => {
    const x = await request('tools/call', { name, arguments: args })
    const v = JSON.parse(x.content[0].text)
    if (expected) assert.equal(v.code, expected)
    else assert.ok(!x.isError, x.content[0].text)
    return v
  }
  return { agent, tool }
}
try {
  const peers = await Promise.all(list.map(connect))
  const all = (fn) => Promise.all(peers.map(fn))
  const lead = peers[0]
  await all(({ tool, agent }) => tool('team_join', { agent, name: agent, role: '并行处理一项工作' }))
  assert.equal((await lead.tool('team_list')).people.length, N)
  const task = 'shared'
  await lead.tool('task_create', {
    agent: lead.agent,
    task,
    title: '多人协作测试',
    goal: '核对并行更新的每份结果。',
    steps: [
      ...list.map((owner, i) => ({ title: '工作' + i, owner, id: owner, after: [] })),
      { title: '汇总结果', after: list, id: 'summary' },
    ],
  })
  const step = (who, action, rev, text) =>
    who.tool('step_update', { task, step: who.agent, agent: who.agent, rev, action, text })
  await all((who) => step(who, 'start', 1, '开始处理'))
  await all((who) => step(who, 'progress', 2, '已经整理好内容'))
  await all((who) => step(who, 'progress', 3, '开始核对彼此的结果'))
  const status = async () => (await lead.tool('task_get', { task })).task
  const acting = await status()
  assert.equal(acting.active.length, N)
  assert.equal(acting.ready.length, 0)
  await all((who, i) => step(who, 'complete', 4, '提交结果 ' + (i + 1)))
  const now = await status()
  assert.deepEqual(now.ready, ['summary'])
  assert.equal(now.done, N)
  assert.equal(now.rev, 1 + N * 4)
  for (let i = 0; i < N; i++) assert.equal(now.steps[i].note, '提交结果 ' + (i + 1))
  await lead.tool('step_update', { agent: lead.agent, task, step: 'summary', action: 'start', rev: 1 })
  await lead.tool('step_update', {
    agent: lead.agent,
    task,
    step: 'summary',
    action: 'complete',
    rev: 2,
    text: '已收齐 12 份结果。',
  })
  const result = await status()
  assert.equal(result.history.length, 50)
  assert.equal(result.state, 'done')
  assert.equal(result.done, 13)
  assert.equal(result.steps.at(-1).note, '已收齐 12 份结果。')
  console.log('12 independent MCP processes; 12 parallel steps and 1 join; all updates present')
} finally {
  const exits = clients.map((c) => (c.exitCode === null ? once(c, 'exit') : Promise.resolve()))
  clients.forEach((c) => c.stdin.end())
  await Promise.all(exits)
  await rm(dir, { force: true, recursive: true })
}
