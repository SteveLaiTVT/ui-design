import { getBrowser, open, btn, click, shot, ready, delay } from './helpers.mjs'
import { ResourceUpdatedNotificationSchema } from '@modelcontextprotocol/sdk/types.js'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { spawn, execFileSync } from 'node:child_process'
import { mkdtemp, rm, stat } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { once } from 'node:events'
import { randomBytes } from 'node:crypto'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'
const script = resolve(process.env.PACKED || 'release', 'luma.mjs')
const dir = await mkdtemp(join(tmpdir(), 'luma-todo-'))
const version = process.env.TESTNODE || process.execPath
const port = Number(process.env.TESTPORT || 4928)
const base = 'http://127.0.0.1:' + port
const token = randomBytes(32).toString('hex')
const env = { ...process.env, LUMA_DATA_DIR: dir, LUMA_PORT: String(port), LUMA_MCP_TOKEN: token }
const clients = []
let host, b
const launch = async () => {
  host = spawn(version, [script], { env, stdio: ['ignore', 'pipe', 'pipe'] })
  host.stderr.on('data', (x) => {
    if (!x.toString().includes('ExperimentalWarning')) console.log(x.toString().slice(0, 120))
  })
  await Promise.race([
    once(host.stdout, 'data'),
    once(host, 'exit').then(() => {
      throw Error('server exited')
    }),
  ])
}
const terminate = async () => {
  if (host && host.exitCode === null) {
    host.kill('SIGTERM')
    await once(host, 'exit')
  }
}
const client = async (name, http = false) => {
  const api = new Client({ name, version: '1.0.0' })
  const transport = http
    ? new StreamableHTTPClientTransport(new URL(base + '/mcp'), {
        requestInit: { headers: { Authorization: 'Bearer ' + token } },
      })
    : new StdioClientTransport({
        command: version,
        args: [script, '--mcp', '--as', name],
        env: { LUMA_DATA_DIR: dir },
        stderr: 'pipe',
      })
  await api.connect(transport)
  clients.push(api)
  const call = async (tool, values = {}, err = '') => {
    const result = await api.callTool({ name: tool, arguments: values })
    const out = JSON.parse(result.content[0].text)
    if (err) assert.equal(out.code, err, JSON.stringify(out).slice(0, 140))
    else {
      assert.ok(!result.isError, JSON.stringify(out).slice(0, 160))
      assert.deepEqual(out, result.structuredContent)
    }
    return out
  }
  return { api, call }
}
const view = async () => await fetch(base + '/api/view').then((r) => r.json())
try {
  await launch()
  const settings = JSON.parse(execFileSync(version, [script, '--config'], { encoding: 'utf8', env }))
  const initial = await view()
  assert.deepEqual(initial.board, { version: 0, people: [], tasks: [] })
  assert.deepEqual(JSON.parse(initial.config), settings)
  assert.equal(initial.mode, 'local')
  assert.equal((await stat(join(dir, 'board.sqlite'))).mode & 0o777, 0o600)
  assert.equal((await fetch(base + '/api/view?v=0')).status, 204)
  assert.equal(
    (await fetch(base + '/api/view', { headers: { Origin: 'https://sample.invalid' } })).status,
    403,
  )
  assert.equal((await fetch(base + '/mcp', { method: 'POST' })).status, 401)
  const [a, c, d] = await Promise.all([client('lan'), client('mo'), client('team', true)])
  assert.equal((await a.api.listTools()).tools.length, 10)
  assert.equal((await d.api.listResources()).resources.length, 2)
  assert.equal((await c.api.listResourceTemplates()).resourceTemplates.length, 1)
  await a.api.ping()
  console.log('SDK ready, two stdio peers and HTTP')
  await Promise.all([
    a.call('team_join', { agent: 'lan', name: '小岚', role: '路线规划', face: 'bird' }),
    c.call('team_join', { agent: 'mo', name: '墨墨', role: '资料查证', face: 'octopus' }),
  ])
  assert.equal((await d.call('team_list')).people.length, 2)
  await a.call('team_join', { agent: 'mo', name: '小墨', role: '换名', replace: true }, 'FORBIDDEN')
  const task = 'weekend'
  const raw = {
    agent: 'lan',
    task,
    title: '海边周末',
    goal: '安排一次轻松的海边散步和野餐。',
    icon: 'travel',
    steps: [
      { id: 'route', title: '选一条散步路线' },
      { id: 'menu', title: '搭配野餐菜单', owner: 'mo', after: [] },
      { id: 'pack', title: '确认行程与物品', owner: null, after: ['route', 'menu'] },
    ],
  }
  await a.call('task_create', raw)
  await a.call('task_create', raw, 'CONFLICT')
  const get = async () => (await a.call('task_get', { task })).task
  const route = { agent: 'lan', task, step: 'route' }
  const meal = { agent: 'mo', task, step: 'menu' }
  const pack = { agent: 'lan', task, step: 'pack' }
  const action = (api, what, rev, action, text, err = '', more = {}) =>
    api.call('step_update', { ...what, rev, action, text, ...more }, err)
  await action(a, pack, 1, 'start', '提前', 'DEPENDENCY')
  await Promise.all([
    action(a, route, 1, 'start', '正在比较两段步道'),
    action(c, meal, 1, 'start', '正在排除不适合携带的菜品'),
  ])
  assert.equal((await get()).active.length, 2)
  await action(c, { ...route, agent: 'mo' }, 2, 'progress', '错误负责人', 'FORBIDDEN')
  await action(a, route, 1, 'start', '版本落后', 'CONFLICT')
  await action(c, meal, 2, 'wait', '时间已过', 'INVALID', { checkAt: '2001-01-22T08:00:00Z' })
  await a.call('ask_user', {
    ...route,
    rev: 2,
    question: '想看日出还是日落？',
    context: '两个时段都能到达，日落时人更少。',
    options: [{ label: '日出' }, { label: '日落', recommended: true }],
  })
  await action(a, route, 3, 'complete', '不能代选', 'CONFLICT')
  await action(c, meal, 2, 'progress', '已找到两种合适的三明治')
  const when = new Date(Date.now() + 3600000).toISOString()
  await action(c, meal, 3, 'wait', '等面包店确认无坚果配方，收到回复后选定食物', '', { checkAt: when })
  await action(c, meal, 4, 'handoff', '由小岚继续与店家核对过敏原', '', { to: 'lan' })
  const detail = await get()
  assert.equal(detail.steps[1].owner, 'lan')
  assert.equal(detail.steps[1].checkAt, when)
  assert.equal(detail.state, 'decision')
  assert.equal(detail.done, 0)
  const f = (await a.api.readResource({ uri: 'luma://board/tasks/' + task })).contents[0].text
  assert.equal(JSON.parse(f).state, 'decision')
  const fake = await fetch(base + '/mcp', {
    method: 'POST',
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 9,
      method: 'tools/call',
      params: { name: 'answer', arguments: { task, step: 'route', text: '日出' } },
    }),
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
  }).then((r) => r.json())
  assert.equal(fake.error.code, -32602)
  const taskAnswer = {
    task,
    step: 'route',
    rev: 3,
    questionId: detail.steps[0].question.id,
    text: '日出',
  }
  const respond = async (origin = '', key = '') =>
    fetch(base + '/api/answer', {
      method: 'POST',
      body: JSON.stringify(taskAnswer),
      headers: { 'Content-Type': 'application/json', Origin: origin, 'X-Luma-UI': key },
    })
  assert.equal((await respond(base)).status, 403)
  assert.equal((await respond('https://example.invalid', initial.changeKey)).status, 403)
  console.log('concurrent, ownership, dependencies, stale revisions, decision lock and handoff passed')
  b = await getBrowser()
  const events = []
  a.api.setNotificationHandler(ResourceUpdatedNotificationSchema, ({ params }) => {
    events.push(params.uri)
  })
  await a.api.subscribeResource({ uri: 'luma://board/tasks/' + task })
  const { p, issues } = await open(b, 1120, 850, base + '/')
  await p.locator('.question').waitFor()
  assert.equal(await btn(p, '协作空间').isVisible(), true)
  await shot(p, 'shared')
  await click(p, '接入助手')
  assert.deepEqual(JSON.parse(await p.locator('.config pre').first().innerText()), settings)
  await click(p, '关闭')
  await p.locator('.question .primary-button').click()
  await click(p, '确认选择')
  await p.locator('[data-task=weekend]').waitFor()
  assert.equal((await respond(base, initial.changeKey)).status, 409)
  assert.match(await p.locator('[data-task=weekend]').innerText(), /已回复/)
  for (let i = 0; i < 30 && !events.length; i++) await delay(p, 100)
  assert.deepEqual(events, ['luma://board/tasks/' + task])
  await a.api.unsubscribeResource({ uri: events[0] })
  console.log('resource subscription received user change')
  const queue = (await a.call('work_queue', { agent: 'lan' })).items
  assert.equal(queue.find((x) => x.step === 'route').lastAnswer, '日落')
  assert.equal(queue.find((x) => x.step === 'menu').next, 'await_external')
  assert.equal((await get()).done, 0)
  await action(a, route, 4, 'start', '按日落重新安排时间')
  await action(a, route, 5, 'complete', '黄昏走海边步道')
  assert.equal((await get()).state, 'waiting')
  const refresh = async () => {
    await p.evaluate(() => window.dispatchEvent(new Event('focus')))
    await delay(p, 170)
  }
  await refresh()
  await p.locator('[data-task=weekend].waiting').waitFor()
  await p.locator('[data-task=weekend]').click()
  await p.locator('.wait-time').waitFor()
  await shot(p, 'shared-wait')
  await click(p, '关闭')
  const update = { ...meal, agent: 'lan' }
  await action(a, update, 5, 'start', '已经收到面包店的回复')
  await action(a, update, 6, 'complete', '已排除坚果配方', 'INVALID', { link: 'javascript:alert(1)' })
  await action(a, update, 6, 'complete', '已选好无坚果配方三明治')
  assert.equal((await get()).steps[1].checkAt, undefined)
  console.log('UI and agent round-trip, wait, resume and stale answer passed')
  const race = await Promise.all([
    a.api.callTool({ name: 'step_update', arguments: { ...pack, action: 'start', rev: 1 } }),
    c.api.callTool({ name: 'step_update', arguments: { ...pack, agent: 'mo', action: 'start', rev: 1 } }),
  ])
  assert.equal(race.filter((x) => !x.isError).length, 1)
  assert.equal(JSON.parse(race.find((x) => x.isError).content[0].text).code, 'CONFLICT')
  const winner = (await get()).steps[2].owner
  await action(
    winner === 'lan' ? a : c,
    { ...pack, agent: winner },
    2,
    'complete',
    '野餐和路线已确认，带上餐垫、水和三明治。',
    '',
    { link: 'https://example.org/picnic' },
  )
  await refresh()
  await click(p, '已完成')
  await p.locator('[data-task=weekend]').click()
  await p.locator('.outcome').waitFor()
  assert.equal(await p.locator('.outcome a').getAttribute('href'), 'https://example.org/picnic')
  await shot(p, 'shared-done')
  await click(p, '关闭')
  await click(p, '协作空间')
  await p.locator('.workspace-pop').getByText('示例空间').click()
  await p.locator('[data-task=briefing]').waitFor()
  await p.locator('.question .other').click()
  await click(p, '我有别的想法')
  await p.locator('.write textarea').fill('查一下更早出发的车次')
  await click(p, '确认回复')
  await p.locator('[data-task=hangzhou]').waitFor()
  assert.equal((await view()).board.tasks.length, 1)
  await click(p, '示例空间')
  await p.locator('.workspace-pop').getByText('协作空间').click()
  await click(p, '已完成')
  await p.locator('[data-task=weekend]').waitFor()
  await p.goto(base + '/?preview=fold')
  await p.frameLocator('iframe').locator('.second').waitFor()
  await p.frameLocator('iframe').getByRole('button', { name: '已完成', exact: true }).click()
  await p.frameLocator('iframe').locator('[data-task=weekend]').waitFor()
  assert.deepEqual(issues, [])
  await p.close()
  assert.equal((await a.call('task_list')).total, 0)
  assert.equal((await a.call('task_list', { state: 'done' })).total, 1)
  assert.equal((await get()).done, 3)
  const prev = await get()
  await a.call('task_revise', { task, agent: 'lan', title: raw.title, goal: raw.goal, rev: prev.rev })
  await c.call('step_add', { agent: 'mo', task, rev: prev.rev, plan: { title: '补充信息' } }, 'CONFLICT')
  await c.call('step_add', { agent: 'mo', task, rev: (await get()).rev, plan: { title: '补充信息' } })
  assert.equal((await get()).total, 4)
  console.log('single winner, final result, isolated demo and embedded layout passed')

  const boardPage = await open(b, 1280, 850, base + '/')
  const ui = boardPage.p
  const openDialog = () => ui.locator('dialog[open]')
  const say = async (label) => {
    await openDialog().getByRole('button', { name: label, exact: true }).click()
    await ready(ui)
  }
  const sync = async () => {
    await ui.evaluate(() => window.dispatchEvent(new Event('focus')))
    await delay(ui, 160)
  }
  const request = async (title, owner, desc) => {
    await click(ui, '文字添加任务')
    await click(ui, '手动填写')
    const input = ui.getByLabel('任务名称')
    await input.fill(title)
    assert.equal(await ui.getByLabel('由谁处理').inputValue(), '')
    if (owner) await ui.getByLabel('由谁处理').selectOption(owner)
    if (desc) {
      await say('说明')
      await ui.getByLabel('任务说明').fill(desc)
    }
    await say('添加任务')
    const row = ui.locator('.sheet .task-row').filter({ hasText: title }).first()
    await row.waitFor()
    return await row.getAttribute('data-task')
  }
  const userOp = async (payload, key = initial.changeKey, origin = base) =>
    fetch(base + '/api/task', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: origin, 'X-Luma-UI': key },
      body: JSON.stringify(payload),
    })
  const probe = { op: 'task_request', task: 'test-reject', title: '未授权', owner: 'user' }
  assert.equal((await userOp(probe, '')).status, 403)
  assert.equal((await userOp(probe, initial.changeKey, 'https://other.invalid')).status, 403)
  assert.equal((await userOp({ ...probe, op: 'step_update' })).status, 403)
  const delegated = await request('整理差旅票据', 'mo', '只整理电子发票，不要提交。')
  const self = await request('我自己核对报销表', 'user')
  const free = await request('收集公开行业资料')
  const queued = async (conn, agent, which) =>
    (await conn.call('work_queue', { agent })).items.find((t) => t.task === which)
  const assigned = await queued(c, 'mo', delegated)
  assert.equal(assigned.goal, '只整理电子发票，不要提交。')
  assert.equal(assigned.requestedBy, 'user')
  assert.equal(assigned.next, 'start')
  assert.equal(await queued(a, 'lan', delegated), undefined)
  assert.equal(await queued(a, 'lan', self), undefined)
  assert.equal(await queued(c, 'mo', self), undefined)
  const unit = (task) => ({ task, step: 's1', agent: 'mo' })
  await action(c, unit(self), 1, 'start', '不应触碰个人任务', 'FORBIDDEN')
  assert.equal((await queued(c, 'mo', free)).next, 'claim_with_start')
  assert.equal((await queued(a, 'lan', free)).next, 'claim_with_start')
  const claimed = await Promise.all(
    [a, c].map((con, i) =>
      con.api.callTool({
        name: 'step_update',
        arguments: { ...unit(free), agent: i ? 'mo' : 'lan', action: 'start', rev: 1 },
      }),
    ),
  )
  assert.equal(claimed.filter((j) => !j.isError).length, 1)
  await action(c, unit(delegated), 1, 'start', '按行程核对发票')
  await sync()
  const target = () => ui.locator('[data-task="' + delegated + '"]')
  await target().click()
  assert.equal(await openDialog().getByText('编辑任务').count(), 0)
  assert.equal((await userOp({ op: 'task_remove', task: delegated, rev: 2 })).status, 409)
  await say('补充说明')
  await openDialog().locator('textarea').fill('只列出本月票据')
  await say('提交说明')
  await openDialog().locator('.updates').waitFor()
  await say('关闭')
  await action(c, unit(delegated), 2, 'complete', '过时的结果', 'CONFLICT')
  const after = await queued(c, 'mo', delegated)
  assert.equal(after.latestInstruction, '只列出本月票据')
  const read = async () => (await c.call('task_get', { task: delegated })).task
  const getOne = async () => (await read()).steps[0]
  assert.equal((await read()).updates[0].text, '只列出本月票据')
  await c.call('ask_user', {
    ...unit(delegated),
    rev: after.rev,
    question: '按哪种方式分组？',
    context: '可按目的地或日期。',
    options: [{ label: '目的地', recommended: true }, { label: '日期' }],
  })
  await sync()
  await click(ui, '待我处理')
  await ui.locator('.question').waitFor()
  assert.equal(await ui.locator('.quick-yes').count(), 0)
  await click(ui, '查看选项')
  await say('确认选择')
  await click(ui, '撤回')
  await ui.locator('.question').waitFor()
  const old = await getOne()
  assert.equal(old.state, 'decision')
  assert.equal(old.answers.length, 0)
  await click(ui, '查看选项')
  await openDialog().getByText('日期', { exact: true }).click()
  await say('确认选择')
  await ui.locator('.toast').getByText('撤回').waitFor()
  const choice = await getOne()
  assert.equal(choice.answers[0].text, '日期')
  await action(c, unit(delegated), choice.rev, 'start', '按日期整理')
  const conflict = ui.waitForResponse((r) => r.url().endsWith('/api/task') && r.status() === 409)
  await click(ui, '撤回')
  await conflict
  await ui.locator('.toast.alert').waitFor()
  assert.match(await ui.locator('.toast.alert').innerText(), /助手已经继续/)
  assert.equal((await getOne()).state, 'active')
  assert.equal((await getOne()).answers[0].text, '日期')
  await action(c, unit(delegated), choice.rev + 1, 'complete', '已按日期整理本月电子发票，未提交报销。')
  await sync()
  await click(ui, '已完成')
  await target().click()
  assert.match(await openDialog().locator('.outcome').innerText(), /按日期整理/)
  await say('关闭')
  await click(ui, '全部任务')
  await click(ui, '完成「我自己核对报销表」')
  await click(ui, '已完成')
  await ui.locator('[data-task="' + self + '"]').waitFor()
  await click(ui, '重新打开「我自己核对报销表」')
  await click(ui, '全部任务')
  await ui.locator('[data-task="' + self + '"]').click()
  await say('编辑任务')
  await say('删除任务')
  await say('确认删除')
  assert.ok(!(await view()).board.tasks.some((t) => t.id === self))
  await click(ui, '文字添加任务')
  const briefText = '帮我准备一份新能源汽车行业分析报告，先别发送'
  await ui.getByLabel('想做的事').fill(briefText)
  await say('记下来')
  await ui.locator('.capture-receipt').waitFor()
  const created = (await view()).board.tasks.find((t) => t.goal === briefText)
  assert.equal(created.steps.length, 3)
  assert.equal(created.facts[0].text, '先不发送')
  assert.equal(await queued(c, 'mo', created.id), undefined)
  assert.equal(await queued(a, 'lan', created.id), undefined)
  await say('交给墨墨')
  await openDialog().waitFor({ state: 'hidden' })
  const assignedPlan = await queued(c, 'mo', created.id)
  assert.equal(assignedPlan.goal, briefText)
  assert.deepEqual(assignedPlan.facts, created.facts)
  assert.equal(assignedPlan.next, 'start')
  assert.equal(assignedPlan.step, 's1')
  assert.equal(await queued(a, 'lan', created.id), undefined)
  const byAgent = (await c.call('task_get', { task: created.id })).task
  assert.deepEqual(byAgent.facts, created.facts)
  assert.equal(byAgent.steps[1].ready, false)
  assert.equal(byAgent.steps[0].owner, 'mo')
  assert.ok(boardPage.issues.length <= 1 && boardPage.issues.every((x) => x.includes('409 (Conflict)')))
  await ui.close()
  console.log(
    'UI -> work queue, claim race, note conflict, answer undo before/after resume, access checks and self-managed tasks passed',
  )

  await Promise.all(clients.map((x) => x.close()))
  clients.length = 0
  const final = (await view()).board
  await terminate()
  await launch()
  assert.deepEqual((await view()).board, final)
  console.log('database persisted across restart. All checks passed', final.version)
} finally {
  if (b) await b.close()
  await Promise.allSettled(clients.map((x) => x.close()))
  await terminate()
  await rm(dir, { recursive: true, force: true })
}
