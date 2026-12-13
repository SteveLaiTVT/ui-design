export const faces = ['bird', 'cat', 'sprout', 'octopus'] as const
export const categories = [
  'travel',
  'photo',
  'food',
  'document',
  'coffee',
  'parcel',
  'report',
  'slides',
  'money',
  'meeting',
  'receipt',
  'letter',
  'analysis',
  'general',
] as const
export type Face = (typeof faces)[number]
export type Category = (typeof categories)[number]
export type Person = { id: string; name: string; role: string; face: Face }
export type Pick = { label: string; detail?: string; recommended?: boolean }
export type Question = { id: string; title: string; context: string; options: Pick[]; by: string }
export type Answer = { question: Question; text: string; at: string }
export type Phase = 'queued' | 'active' | 'waiting' | 'decision' | 'done'
export type Step = {
  id: string
  title: string
  owner: string | null
  after: string[]
  state: Phase
  rev: number
  note: string
  question?: Question
  answers: Answer[]
  checkAt?: string
  link?: string
  at: string
}
export type TaskFact = { kind: 'time' | 'route' | 'budget' | 'note'; text: string }
export type History = { by: string; text: string; step?: string; at: string }
export type Task = {
  id: string
  title: string
  goal: string
  icon: Category
  by: string
  steps: Step[]
  history: History[]
  updates?: { text: string; at: string }[]
  checklist?: boolean
  clarify?: string
  facts?: TaskFact[]
  utterances?: string[]
  submittedAt?: string
  accepted?: boolean
  at: string
  rev: number
}
export type Board = { version: number; people: Person[]; tasks: Task[] }
export type Input = Record<string, unknown>
export type Op = { op: string; values: Input }
export type Pending = { task: Task; step: Step; question: Question }
export const blank = (): Board => ({ version: 0, people: [], tasks: [] })
export const person = (b: Board, id?: string | null) => b.people.find((p) => p.id === id)
export const ownerIds = (task: Task) => [
  ...new Set(task.steps.map((s) => s.owner).filter(Boolean) as string[]),
]
export const collaborators = (t: Task) => [
  ...new Set([...ownerIds(t), t.by, ...t.history.map((e) => e.by)].filter((id) => id !== 'user')),
]
export const ready = (t: Task, s: Step) =>
  s.after.every((id) => t.steps.find((p) => p.id === id)?.state === 'done')
export const openSteps = (t: Task) => t.steps.filter((s) => s.state === 'queued' && ready(t, s))
export const completeCount = (t: Task) => t.steps.filter((s) => s.state === 'done').length
export const need = (t: Task) => t.steps.filter((s) => s.state === 'decision' && s.question)
export function status(t: Task): Phase {
  if (need(t).length) return 'decision'
  if (t.steps.some((s) => s.state === 'active')) return 'active'
  if (openSteps(t).length) return 'queued'
  if (t.steps.some((s) => s.state === 'waiting')) return 'waiting'
  return 'done'
}
export function primary(t: Task) {
  return (
    need(t)[0] ||
    t.steps.find((s) => s.state === 'active') ||
    openSteps(t)[0] ||
    t.steps.find((s) => s.state === 'waiting') ||
    t.steps[t.steps.length - 1]
  )
}
export function progressLine(t: Task) {
  const s = primary(t)
  if (s.question) return s.question.title
  if (t.clarify && status(t) !== 'done') return '待补充 · ' + t.clarify
  if (s.state === 'queued' && s.owner === 'user')
    return t.checklist ? '接下来 · ' + s.title : t.goal !== t.title ? t.goal : '自己处理'
  if (s.state === 'queued' && t.by === 'user' && !t.checklist && !s.answers.length)
    return s.note || (s.owner ? '等待助手开始' : '等待助手认领')
  if (s.state === 'queued')
    return (s.answers.length ? '已回复，等待继续 · ' : s.owner ? '下一步 · ' : '待接手 · ') + s.title
  return s.note || s.title
}
export function brief(t: Task) {
  const s = primary(t)
  return {
    id: t.id,
    title: t.title,
    goal: t.goal,
    state: status(t),
    done: completeCount(t),
    total: t.steps.length,
    current: progressLine(t),
    ...(t.facts?.length ? { facts: t.facts } : {}),
    focus: s.id,
    agents: collaborators(t),
    rev: t.rev,
    ready: openSteps(t).map((s) => s.id),
    active: t.steps.filter((s) => s.state === 'active').map((s) => s.id),
    awaitingHuman: need(t).map((s) => s.id),
    waiting: t.steps.filter((s) => s.state === 'waiting').map((s) => s.id),
  }
}
export function pending(tasks: Task[]): Pending[] {
  return tasks.flatMap((task) => need(task).map((step) => ({ task, step, question: step.question! })))
}
export class Issue extends Error {
  code: string
  constructor(code: string, message: string) {
    super(message)
    this.code = code
  }
}
function requireThat(ok: unknown, code: string, message: string): asserts ok {
  if (!ok) throw new Issue(code, message)
}
function word(v: unknown, desc: string, max = 96): string {
  requireThat(
    typeof v === 'string' &&
      v.trim() &&
      v.trim().length <= max &&
      !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v),
    'INVALID',
    desc + '需填写 1 到 ' + max + ' 个字符',
  )
  return v.trim()
}
function key(v: unknown): string {
  const x = word(v, '标识', 72)
  requireThat(
    /^[a-zA-Z0-9][\w.-]*$/.test(x) && x !== 'user',
    'INVALID',
    '请使用英文、数字和短横线作为唯一标识，user 为保留名称',
  )
  return x
}
function dictionary(v: unknown): Input {
  requireThat(v !== null && typeof v === 'object' && !Array.isArray(v), 'INVALID', '请传入对象')
  return v as Input
}
function member(b: Board, v: unknown) {
  const who = person(b, key(v))
  requireThat(who, 'UNKNOWN_AGENT', '需要先通过 team_join 注册助手')
  return who
}
export function getTask(b: Board, id: unknown): Task {
  const t = b.tasks.find((t) => t.id === id)
  requireThat(t, 'NOT_FOUND', '没有找到这项任务，请刷新任务列表')
  return t
}
function checked(r: unknown, rev: number) {
  requireThat(
    typeof r === 'number' && r === rev,
    'CONFLICT',
    '这条记录已经更新，请重新读取最新版本后再操作',
  )
}
function defineStep(b: Board, values: Input, earlier: Step[], defaultAgent: string, at: string): Step {
  const id = values.id === undefined ? 's' + (earlier.length + 1) : key(values.id)
  requireThat(!earlier.some((x) => x.id === id), 'CONFLICT', '步骤标识已存在')
  const deps = values.after ?? (earlier.length ? [earlier[earlier.length - 1].id] : [])
  requireThat(
    Array.isArray(deps) &&
      deps.length <= earlier.length &&
      deps.every((d) => earlier.some((x) => x.id === d)) &&
      new Set(deps).size === deps.length,
    'INVALID',
    '依赖只能指向已经列出的步骤，互不依赖请传空数组',
  )
  const owner = values.owner === null ? null : member(b, values.owner ?? defaultAgent).id
  return {
    id,
    title: word(values.title, '步骤名称', 96),
    owner,
    after: deps.slice(),
    state: 'queued',
    rev: 1,
    note: '',
    answers: [],
    at,
  }
}
function note(t: Task, at: string, by: string, text: string, step?: Step) {
  if (t.by === 'user' && by !== 'user') t.accepted = true
  t.at = at
  t.rev++
  if (step) {
    step.rev++
    step.at = at
  }
  t.history.unshift({ by, text, at, ...(step ? { step: step.id } : {}) })
  if (t.history.length > 50) t.history.length = 50
}
function question(v: Input, s: Step, actor: string, t: Task) {
  const opts = v.options
  requireThat(
    Array.isArray(opts) && opts.length >= 1 && opts.length <= 4,
    'INVALID',
    '请给出 1 至 4 个选项，也允许用户自由回复',
  )
  const options = opts.map((item) => {
    const opt = dictionary(item)
    return {
      label: word(opt.label, '选项', 64),
      ...(opt.detail ? { detail: word(opt.detail, '差异', 220) } : {}),
      recommended: opt.recommended === true,
    }
  })
  requireThat(
    new Set(options.map((o) => o.label)).size === options.length &&
      options.filter((o) => o.recommended).length <= 1,
    'INVALID',
    '选项应互不重复，最多推荐一个选项',
  )
  return {
    id: t.id + ':' + s.id + ':' + s.rev,
    title: word(v.question, '问题', 150),
    by: actor,
    context: word(v.context, '需要本人判断的原因', 380),
    options,
  }
}
function edit(b: Board, { op, values: v }: Op, at: string, human: boolean) {
  if (op === 'team_join') {
    const id = key(v.agent)
    const last = person(b, id)
    const face = v.face ?? last?.face ?? faces[b.people.length % faces.length]
    requireThat(faces.includes(face as Face), 'INVALID', '请选择一种头像')
    const data = {
      id,
      name: word(v.name, '助手名', 30),
      role: word(v.role, '分工', 96),
      face: face as Face,
    }
    if (last) {
      if (data.name === last.name && data.role === last.role && data.face === last.face) return false
      requireThat(v.replace === true, 'CONFLICT', '此助手标识已注册，修改分工需明确传入 replace')
      Object.assign(last, data)
    } else {
      requireThat(b.people.length < 200, 'LIMIT', '协作成员已达上限')
      b.people.push(data)
    }
    return
  }
  if (human && op !== 'answer') return humanEdit(b, op, v, at)
  const by = op === 'answer' && human ? 'user' : member(b, v.agent).id
  if (op === 'task_create') {
    const id = key(v.task)
    requireThat(!b.tasks.some((t) => t.id === id), 'CONFLICT', '任务标识已存在，请读取该任务后继续')
    const entries = v.steps
    requireThat(
      Array.isArray(entries) && entries.length > 0 && entries.length <= 60,
      'INVALID',
      '每项任务请列出 1 至 60 个步骤',
    )
    const steps: Step[] = []
    for (const entry of entries) steps.push(defineStep(b, dictionary(entry), steps, by, at))
    const icon = (v.icon ?? 'general') as Category
    requireThat(categories.includes(icon), 'INVALID', '不支持此分类')
    const title = word(v.title, '任务名称', 88)
    const goal = word(v.goal, '预期结果', 480)
    b.tasks.unshift({
      id,
      title,
      steps,
      at,
      icon,
      by,
      goal,
      rev: 1,
      history: [{ by, text: '建立任务，列出 ' + steps.length + ' 个步骤', at }],
    })
    return
  }
  const t = getTask(b, v.task)
  if (op === 'step_add' || op === 'task_revise') {
    requireThat(collaborators(t).includes(by), 'FORBIDDEN', '只有协作者可以修改计划')
    checked(v.rev, t.rev)
    if (op === 'step_add') {
      requireThat(t.steps.length < 60, 'LIMIT', '任务已有 60 个步骤')
      const step = defineStep(b, dictionary(v.plan), t.steps, by, at)
      t.steps.push(step)
      note(t, at, by, '新增步骤「' + step.title + '」')
    } else {
      requireThat(by === t.by, 'FORBIDDEN', '只有发起者可以修改任务目标')
      t.title = word(v.title, '任务名称', 88)
      t.goal = word(v.goal, '预期结果', 480)
      note(t, at, by, '更新了任务目标')
    }
    return
  }
  const s = t.steps.find((s) => s.id === v.step)
  requireThat(s, 'NOT_FOUND', '没有找到这个步骤')
  checked(v.rev, s.rev)
  if (op === 'answer') {
    requireThat(human, 'FORBIDDEN', '回复仅由用户本人提交')
    requireThat(
      s.state === 'decision' && s.question && s.question.id === v.questionId,
      'CONFLICT',
      '这次选择已被处理，请查看最新进展',
    )
    const text = word(v.text, '回复', 800)
    s.answers.push({ question: s.question, text, at })
    delete s.question
    s.state = 'queued'
    s.note = '已收到回复「' + text + '」'
    note(t, at, 'user', '回复「' + text + '」', s)
    return
  }
  requireThat(op === 'step_update' || op === 'ask_user', 'INVALID', '不支持此操作')
  const action = op === 'ask_user' ? 'ask' : v.action
  requireThat(s.state !== 'done', 'CONFLICT', '这一步已经完成')
  if (action === 'handoff') {
    requireThat(
      s.owner === by || (!s.owner && t.by === by) || (t.by === by && s.state === 'queued'),
      'FORBIDDEN',
      '请由当前负责人发起交接',
    )
    requireThat(s.state !== 'decision', 'CONFLICT', '请保留尚未回复的问题')
    const target = member(b, v.to)
    requireThat(target.id !== s.owner, 'INVALID', '接手者已在负责此步骤')
    s.owner = target.id
    if (s.state !== 'waiting') s.state = 'queued'
    const handoff = word(v.text, '交接信息', 500)
    if (s.state !== 'waiting') s.note = handoff
    note(t, at, by, '交给' + target.name + ' · ' + handoff, s)
    return
  }
  requireThat(
    s.owner === by || (s.owner === null && action === 'start'),
    'FORBIDDEN',
    '此步骤需要由负责人维护，或先完成交接',
  )
  requireThat(ready(t, s), 'DEPENDENCY', '请等待前置步骤完成，或先推进互不依赖的步骤')
  requireThat(s.state !== 'decision', 'CONFLICT', '正在等待本人回复，暂不能推进此步骤')
  if (action === 'start') {
    requireThat(
      s.state === 'queued' || s.state === 'waiting',
      'CONFLICT',
      '只有就绪或等待中的步骤可以开始',
    )
    const again = s.state === 'waiting' || s.answers.length > 0
    s.owner = by
    s.state = 'active'
    delete s.checkAt
    s.note = v.text ? word(v.text, '当前进展', 320) : s.title
    note(t, at, by, (again ? '继续' : '开始') + '「' + s.title + '」', s)
    return
  }
  requireThat(s.state === 'active', 'CONFLICT', '请先开始这一步')
  if (action === 'ask') {
    s.question = question(v, s, by, t)
    s.state = 'decision'
    s.note = s.question.context
    note(t, at, by, '请你决定 · ' + s.question.title, s)
    return
  }
  if (action === 'progress') {
    s.note = word(v.text, '当前进展', 320)
    note(t, at, by, s.note, s)
    return
  }
  if (action === 'wait') {
    s.state = 'waiting'
    s.note = word(v.text, '等待原因和恢复条件', 320)
    if (v.checkAt !== undefined) {
      const value = word(v.checkAt, '检查时间', 50)
      requireThat(
        /^\d{4}-\d\d-\d\dT.+(?:Z|[-+]\d\d:\d\d)$/.test(value) &&
          Number.isFinite(Date.parse(value)) &&
          Date.parse(value) > Date.parse(at),
        'INVALID',
        '检查时间须为含时区的未来时间',
      )
      s.checkAt = new Date(value).toISOString()
    }
    note(t, at, by, s.note, s)
    return
  }
  if (action === 'complete') {
    s.note = word(v.text, '实际结果', 1400)
    if (v.link !== undefined) {
      const link = word(v.link, '结果链接', 1500)
      let url: URL | undefined
      try {
        url = new URL(link)
      } catch {}
      requireThat(
        url && url.protocol === 'https:' && !url.username && !url.password,
        'INVALID',
        '仅可附上 HTTPS 结果链接',
      )
      s.link = url.href
    }
    s.state = 'done'
    note(t, at, by, '完成「' + s.title + '」', s)
    return
  }
  throw new Issue('INVALID', '不支持的步骤操作')
}
export function apply(board: Board, action: Op, at = new Date().toISOString(), human = false): Board {
  const next = structuredClone(board)
  if (edit(next, action, at, human) === false) return board
  next.version = board.version + 1
  return next
}
export function answer(b: Board, p: Pending, text: string) {
  return apply(
    b,
    {
      op: 'answer',
      values: { task: p.task.id, step: p.step.id, rev: p.step.rev, questionId: p.question.id, text },
    },
    new Date().toISOString(),
    true,
  )
}

export const userActions = [
  'task_request',
  'task_change',
  'task_remove',
  'task_message',
  'personal_tick',
  'answer_back',
] as const
export const selfManaged = (t: Task) => t.by === 'user' && t.steps.every((s) => s.owner === 'user')
export const canEdit = (t: Task) =>
  t.by === 'user' &&
  (selfManaged(t) ||
    (!t.accepted &&
      t.steps.every((s) => s.state === 'queued' && !s.answers.length) &&
      t.history.every((e) => e.by === 'user')))
export const isActionable = (t: Task) =>
  status(t) === 'decision' || (selfManaged(t) && status(t) !== 'done')
export const newId = () =>
  't' +
  Array.from(crypto.getRandomValues(new Uint8Array(14)), (n) => n.toString(16).padStart(2, '0')).join('')
function typeOfTask(title: string): Category {
  if (/差旅|出差|旅行|航班|高铁|机票|酒店|车票|行程|旅游/.test(title)) return 'travel'
  if (/餐|饮食|买菜/.test(title)) return 'food'
  if (/报告|分析|数据|调研/.test(title)) return 'analysis'
  if (/费用|预算|财务|报销|发票|收支/.test(title)) return 'money'
  if (/汇报|演示|方案|幻灯片|PPT/i.test(title)) return 'slides'
  if (/邮件|邮箱/.test(title)) return 'letter'
  if (/会议|纪要|会谈|面试/.test(title)) return 'meeting'
  if (/图|照片|相册/.test(title)) return 'photo'
  if (/单据|凭证/.test(title)) return 'receipt'
  if (/计划|文档|合同|资料|整理/.test(title)) return 'document'
  return 'general'
}
function taskFacts(values: unknown): TaskFact[] | undefined {
  if (values === undefined) return
  requireThat(Array.isArray(values) && values.length <= 5, 'INVALID', '最多添加 5 条任务要点')
  return values.map((value) => {
    const item = dictionary(value)
    const kind = item.kind
    requireThat(
      kind === 'time' || kind === 'route' || kind === 'note' || kind === 'budget',
      'INVALID',
      '要点类型无效',
    )
    return { kind, text: word(item.text, '任务要点', 48) }
  })
}
function humanEdit(b: Board, op: string, v: Input, at: string) {
  if (op === 'task_request' || op === 'task_change') {
    const id = key(v.task)
    const prev = op === 'task_change' ? getTask(b, id) : null
    if (prev) {
      checked(v.rev, prev.rev)
      requireThat(canEdit(prev), 'CONFLICT', '助手已经接手，可以通过补充说明调整要求')
    } else requireThat(!b.tasks.some((t) => t.id === id), 'CONFLICT', '这项任务已添加')
    const title = word(v.title, '任务名称', 88)
    const goal = v.goal ? word(v.goal, '任务说明', 480) : title
    const owner = v.owner === 'user' ? 'user' : v.owner === null ? null : member(b, v.owner).id
    const facts = taskFacts(v.facts)
    let utterances: string[] | undefined
    if (v.utterances !== undefined) {
      requireThat(
        Array.isArray(v.utterances) && v.utterances.length > 0 && v.utterances.length <= 240,
        'INVALID',
        '请检查录入内容',
      )
      utterances = v.utterances.map((x) => word(x, '原话', 480))
      requireThat(utterances.join('').length <= 960, 'INVALID', '原话太长')
    }
    const clarify = owner === 'user' && v.clarify ? word(v.clarify, '补充问题', 100) : undefined
    const plan = v.steps ?? []
    requireThat(Array.isArray(plan) && plan.length <= 30, 'INVALID', '最多添加 30 个步骤')
    const titles = plan.length ? plan.map((x) => word(x, '步骤', 96)) : [title]
    const progressed = !!prev && completeCount(prev) > 0
    if (progressed)
      requireThat(
        owner === 'user' &&
          titles.length === prev.steps.length &&
          !!plan.length === prev.checklist &&
          (!prev.checklist || prev.steps.every((s, i) => s.title === titles[i])),
        'CONFLICT',
        '部分步骤已经完成，只能修改名称和说明',
      )
    const steps = titles.map((label, i): Step => ({
      id: 's' + (i + 1),
      title: label,
      owner,
      after: i && owner !== 'user' ? ['s' + i] : [],
      state: 'queued',
      rev: (prev?.rev ?? 0) + 1,
      note: '',
      answers: [],
      at,
    }))
    if (!prev) {
      b.tasks.unshift({
        id,
        by: 'user',
        title,
        goal,
        steps,
        checklist: !!plan.length,
        icon: typeOfTask(title),
        at,
        submittedAt: at,
        ...(clarify ? { clarify } : {}),
        ...(facts ? { facts } : {}),
        ...(utterances ? { utterances } : {}),
        rev: 1,
        history: [
          {
            by: 'user',
            text:
              owner === 'user' ? '添加待办' : owner ? '交给' + person(b, owner)?.name : '交给助手认领',
            at,
          },
        ],
      })
    } else {
      prev.title = title
      prev.goal = goal
      prev.icon = typeOfTask(title)
      if (utterances) prev.utterances = utterances
      else delete prev.utterances
      if (facts) prev.facts = facts
      else delete prev.facts
      if (clarify) prev.clarify = clarify
      else delete prev.clarify
      if (!progressed) {
        prev.steps = steps
        prev.checklist = !!plan.length
      } else if (!prev.checklist) prev.steps[0].title = title
      note(prev, at, 'user', '更新了任务信息')
    }
    return
  }
  const t = getTask(b, v.task)
  if (op === 'answer_back') {
    const s = t.steps.find((x) => x.id === v.step)
    requireThat(s, 'NOT_FOUND', '这一步已经更新')
    const a = s.answers.at(-1)
    requireThat(a && a.question.id === v.questionId, 'CONFLICT', '回复已变更，请查看最新任务。')
    requireThat(
      s.state === 'queued' && s.owner === a.question.by,
      'CONFLICT',
      status(t) === 'done'
        ? '助手已经继续并完成任务，无法撤回。'
        : '助手已经继续，无法撤回。可以在详情里补充说明。',
    )
    checked(v.rev, s.rev)
    s.question = { ...a.question, id: t.id + ':' + s.id + ':' + s.rev }
    s.answers.pop()
    s.note = a.question.context
    s.state = 'decision'
    t.history = t.history.filter((e) => !(e.by === 'user' && e.at === a.at && e.step === s.id))
    note(t, at, 'user', '撤回了回复', s)
    return
  }
  if (op === 'task_message') {
    requireThat(status(t) !== 'done', 'CONFLICT', '任务已经完成')
    const text = word(v.text, '补充说明', 500)
    t.updates = [...(t.updates ?? []), { at, text }]
    for (const step of t.steps)
      if (step.state === 'active' || step.state === 'waiting' || step.state === 'queued') {
        step.rev++
        step.at = at
      }
    note(t, at, 'user', '补充说明 · ' + text)
    return
  }
  checked(v.rev, t.rev)
  if (op === 'task_remove') {
    requireThat(canEdit(t), 'CONFLICT', '助手已经接手，请查看最新进展')
    b.tasks = b.tasks.filter((x) => x.id !== t.id)
    return
  }
  if (op === 'personal_tick') {
    requireThat(selfManaged(t), 'FORBIDDEN', '由助手负责的步骤请等待实际结果')
    const step = t.steps.find((s) => s.id === v.step)
    requireThat(step, 'NOT_FOUND', '这一步已不存在')
    const done = step.state !== 'done'
    step.state = done ? 'done' : 'queued'
    step.note = done ? '已亲自完成' : ''
    note(t, at, 'user', (done ? '完成' : '重新打开') + '「' + step.title + '」', step)
    return
  }
  throw new Issue('INVALID', '不支持此操作')
}
