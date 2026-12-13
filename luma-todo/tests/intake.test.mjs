import { test } from 'node:test'
import assert from 'node:assert/strict'
import { organize, validOutline, sampleLine, planTask, transcriptParts } from '../src/intake.ts'
import { apply, blank, progressLine } from '../src/state.ts'

const people = [
  { id: 'lan', name: '小岚', role: '出行规划', face: 'bird' },
  { id: 'he', name: '一禾', role: '财务整理', face: 'sprout' },
  { id: 'ju', name: '阿舟', role: '日程与文档', face: 'octopus' },
  { id: 'mo', name: '墨墨', role: '调研分析', face: 'cat' },
]
const task = (text) => organize(text, people)
const fact = (plan, kind) => plan.facts.find((f) => f.kind === kind)?.text
test('一句话保留动作，不推算截止时间', () => {
  for (const [source, expected] of [
    ['给小林回电话', '给小林回电话'],
    ['提醒我明天下午三点给小林打电话。', '明天下午三点给小林打电话'],
    ['明天提醒我给妈妈打个电话，改到后天', '后天给妈妈打个电话'],
    ['明天去买菜，记得带伞', '明天去买菜，记得带伞'],
    ['取消酒店订单', '取消酒店订单'],
  ]) {
    const t = task(source)
    assert.equal(t.title, expected)
    assert.deepEqual(t.steps, [])
    assert.equal(t.question, undefined)
  }
  assert.equal(fact(task('看看周杰伦演唱会的门票'), 'time'), undefined)
  assert.equal(fact(task('给小林回电话'), 'time'), undefined)
})
test('差旅标出路线、预算和不可越过的要求', () => {
  const t = task(sampleLine)
  assert.equal(t.title, '上海出差安排')
  assert.equal(t.question, undefined)
  assert.equal(t.suggestedOwner, 'lan')
  assert.equal(fact(t, 'time'), '下周五')
  assert.equal(fact(t, 'budget'), '≤ ¥600 / 晚')
  assert.equal(fact(t, 'route'), '杭州 → 上海')
  assert.equal(fact(t, 'note'), '先不预订')
  assert.equal(t.steps.length, 3)
  assert.match(t.steps[1], /会场附近/)
  assert.ok(t.steps.every((step) => !/购买|付款|预订/.test(step)))
  assert.equal(fact(task(sampleLine + '预算改为八百元。'), 'budget'), '¥800 / 晚')
  assert.equal(fact(task('预算一万五'), 'budget'), '¥15000')
  assert.equal(fact(task('幫我訂下週五從台北到高雄的高鐵票，先不要下單'), 'time'), '下周五')
})
test('转写强调保留原话和字序', () => {
  const line = ' 下周五去上海，预算 600 元，先别订。'
  const chunks = transcriptParts(line)
  assert.equal(chunks.map((c) => c.text).join(''), line)
  assert.deepEqual(
    chunks.filter((c) => c.highlight).map((c) => c.text),
    ['下周五', '预算 600 元', '先别订'],
  )
  assert.equal(fact(task('看看周六去杭州的高铁，上午到，先别买票。'), 'time'), '周六上午到')
})
test('只追问一个影响下一步的问题', () => {
  assert.equal(task('明天帮我订一张高铁票').question, '目的地是哪里？')
  assert.equal(task('帮我看看周六去杭州的高铁').question, '从哪里出发？')
  const t = task('帮我看看周六去杭州的高铁。从上海出发')
  assert.equal(t.title, '查询上海到杭州的高铁票')
  assert.equal(t.question, undefined)
  assert.equal(fact(task('帮我查上海到杭州的高铁'), 'route'), '上海 → 杭州')
  assert.equal(task('帮我约个产品评审会').question, '想邀请谁参加？')
  assert.equal(task('帮我约个产品评审会。参会人是王总').question, undefined)
  assert.equal(task('帮我安排下周一下午三点和王总的会议').title, '与王总的会议安排')
})
test('明确的步骤优先于模板，分工只是建议', () => {
  const t = task('准备季度复盘，先收集数据，再整理图表，最后发给同事')
  assert.equal(t.title, '准备季度复盘')
  assert.deepEqual(t.steps, ['收集数据', '整理图表', '发给同事'])
  assert.deepEqual(task('去超市买牛奶、鸡蛋和面包').steps, ['牛奶', '鸡蛋', '面包'])
  assert.equal(task('请帮我整理上周的发票，按项目分类').suggestedOwner, 'he')
  assert.equal(task('我自己负责，整理所有发票').suggestedOwner, undefined)
  assert.equal(task('帮我准备一份新能源汽车行业分析报告').title, '新能源汽车行业分析报告')
  assert.equal(task('让墨墨整理一份行业报告').suggestedOwner, 'mo')
  assert.equal(fact(task('准备演示稿，先不要发送'), 'note'), '先不发送')
  const long = task('测试'.repeat(102))
  assert.ok(long.title.length <= 48)
  assert.match(long.title, /…$/)
})
test('在本机保存要点和追问，补充后更新同一任务并检查版本', () => {
  const initial = {
    op: 'task_request',
    values: {
      task: 'test',
      title: '查看高铁',
      goal: '看看去杭州的高铁',
      owner: 'user',
      steps: [],
      clarify: '从哪里出发？',
      facts: [{ kind: 'route', text: '杭州' }],
    },
  }
  const b = apply(blank(), initial, undefined, true)
  assert.match(progressLine(b.tasks[0]), /从哪里出发/)
  assert.equal(b.tasks[0].facts[0].text, '杭州')
  const edit = {
    op: 'task_change',
    values: {
      ...initial.values,
      title: '查询上海到杭州的高铁票',
      rev: 1,
      clarify: undefined,
      facts: [{ kind: 'route', text: '上海 → 杭州' }],
    },
  }
  const edited = apply(b, edit, undefined, true)
  assert.equal(edited.tasks.length, 1)
  assert.equal(edited.tasks[0].clarify, undefined)
  assert.equal(edited.tasks[0].facts[0].text, '上海 → 杭州')
  assert.throws(
    () => apply(edited, edit, undefined, true),
    (e) => e.code === 'CONFLICT',
  )
  for (const facts of [
    {},
    [{ kind: 'script', text: '不接受' }],
    Array(6).fill({ kind: 'time', text: '周一' }),
  ]) {
    assert.throws(
      () => apply(blank(), { ...initial, values: { ...initial.values, facts } }, undefined, true),
      (e) => e.code === 'INVALID',
    )
  }
})
test('只采纳应用助手允许的字段，阻止异常输出和隐式执行', async () => {
  const incoming = {
    title: '整理资料',
    steps: ['筛选', '汇总'],
    owner: 'lan',
    op: 'task_remove',
    suggestedOwner: 'unknown',
    facts: [{ kind: 'time', text: '下周' }, { kind: 'unsafe', text: 'x' }, null],
  }
  assert.throws(() => validOutline({ title: '', steps: [] }, people))
  assert.throws(() => validOutline({ ...incoming, steps: Array(31).fill('超出数量') }, people))
  assert.throws(() => validOutline({ ...incoming, steps: ['x'.repeat(97)] }, people))
  const safe = validOutline(incoming, people)
  assert.equal(safe.suggestedOwner, undefined)
  assert.ok(!('op' in safe) && !('owner' in safe))
  assert.deepEqual(safe.facts, [incoming.facts[0]])
  const request = new AbortController()
  const calls = []
  try {
    globalThis.window = {
      lumaTaskAgent: {
        organize: async (data) => {
          calls.push(data)
          return incoming
        },
      },
    }
    assert.deepEqual((await planTask('整理资料', people, request.signal)).outline, safe)
    assert.equal(calls[0].text, '整理资料')
    assert.deepEqual(Object.keys(calls[0].people[0]).sort(), ['id', 'name', 'role'])
    window.lumaTaskAgent.organize = async () => ({ steps: 'invalid' })
    const fallback = await planTask('买牛奶', people, request.signal)
    assert.ok(fallback.fallback)
    assert.equal(fallback.outline.title, '买牛奶')
    window.lumaTaskAgent.organize = () => new Promise(() => {})
    const pending = planTask('买牛奶', people, request.signal)
    request.abort()
    await assert.rejects(pending, /取消/)
  } finally {
    delete globalThis.window
  }
})
test('口述改价、改时间和选购偏好会随输入修正', () => {
  const line = '下周五去上海出差，从杭州坐高铁，每晚不超过 800 元，不对，改成 600 元，先别订。'
  assert.equal(fact(task(line), 'budget'), '≤ ¥600 / 晚')
  assert.ok(transcriptParts(line).some((c) => c.superseded && c.text.includes('800')))
  assert.equal(fact(task('明天下午三点和王总开会，不对，改到下午四点'), 'time'), '明天下午四点')
  const shopping = task('帮我给爸妈挑三款手机，预算不超过两千元，最重要的是屏幕要大、续航要好，先别买。')
  assert.equal(shopping.title, '给爸妈挑选三款手机')
  assert.equal(fact(shopping, 'budget'), '≤ ¥2000')
  assert.ok(shopping.facts.some((f) => f.text === '先不购买'))
  assert.ok(shopping.facts.some((f) => f.text.includes('屏幕要大、续航要好')))
  assert.deepEqual(shopping.steps, ['筛选预算内的选项', '对比屏幕尺寸、续航表现'])
})
