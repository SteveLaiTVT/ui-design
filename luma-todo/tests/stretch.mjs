import { getBrowser, open, base, btn, click, shot, ready, delay } from './helpers.mjs'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
const out = await build({
  entryPoints: ['src/example.ts'],
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
})
const { sampleBoard } = await import(
  'data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64')
)
const board = sampleBoard()
board.people.forEach((x) => {
  x.name = '助手的名字很长测试超出容器后表现xyz987654321'
  x.role = '事务提醒和材料整理 AndLongString'.repeat(3)
})
for (let i = 0; i < 12; i++) board.people.push({ ...board.people[i % 4], id: 'extra' + i })
const original = structuredClone(board.tasks.find((t) => t.id === 'briefing'))
for (let i = 0; i < 16; i++) {
  const task = structuredClone(original)
  task.id = 'more' + i
  task.title = '0123456789abcdefghijklmnop'.repeat(3)
  task.goal = '测试任务'.repeat(60)
  task.steps.forEach((s, n) => {
    s.owner = board.people[n].id
    s.title = '步骤名称的超长文本'.repeat(6)
    s.note = 'abcdefghi'.repeat(17)
  })
  if (i === 0) {
    const done = Array.from({ length: 49 }, (_, j) => ({
      ...task.steps[0],
      id: 'step' + j,
      title: '第' + (j + 1) + '步',
    }))
    task.steps = [...done, ...task.steps]
  }
  board.tasks.push(task)
}
for (let j = 0; j < 3; j++) {
  const t = structuredClone(board.tasks[0])
  t.id = 'ask' + j
  t.title = '这是很长很长很长的示例，请假设很长很长的姓名和内容'
  const q = t.steps.find((s) => s.question).question
  q.id = t.id + ':s3:2'
  q.title = '需要选择的情况 LongLongLongStringLongestWord'.repeat(3)
  q.options[0].label = '超长选项'.repeat(14)
  board.tasks.push(t)
}
const b = await getBrowser()
try {
  const { p, issues } = await open(b, 1440, 900)
  await p.addInitScript((data) => {
    localStorage.setItem('luma.focus.sample.2', JSON.stringify(data))
  }, board)
  for (const [w, h, posture] of [
    [1440, 900],
    [320, 680],
    [390, 844],
    [525, 811],
    [601, 810],
    [730, 940],
    [840, 1184],
    [1024, 768],
    [360, 650],
    [720, 820, 'book'],
    [598, 690, 'book'],
    [840, 780, 'table'],
    [390, 840, 'table'],
  ]) {
    const path = base + '?posture=' + (posture || 'flat')
    await p.setViewportSize({ width: w, height: h })
    await p.addInitScript(
      () => (window.__POSTURE__ = new URL(location.href).searchParams.get('posture') || 'flat'),
    )
    await p.goto(path)
    await p.locator('.questions .expose').waitFor()
    const check = async (label) => {
      await ready(p)
      const problems = await p.evaluate(() => {
        const nodes = document.querySelectorAll(
          'html,body,.browse,.sheet,.modal,.modal-surface,.modal-body,.step-body,.step-line,.steps,.contributors,.entry,.option,.option-copy,.question,.task-row,.meter,.agent,.filter-menu,.filter,.group,.dock,.tabs,.pop,.second,.summary-main,.agent-view,.role,.step-body .who,.lead,.task-heading,.intro',
        )
        return [
          ...new Set(
            [...nodes]
              .filter((e) => e.clientWidth > 0 && e.scrollWidth > e.clientWidth + 2)
              .map((n) => [n.className || n.tagName, n.scrollWidth - n.clientWidth].join(' ')),
          ),
        ]
      })
      assert.deepEqual(problems, [], [w, label, ...problems].join('/'))
    }
    await check('base')
    await p.locator('.questions .expose').click()
    assert.equal(await p.locator('.question').count(), 4)
    await check('questions')
    if (!posture) {
      await p.locator('.question .primary-button').nth(1).click()
      await check('choice')
      await click(p, '稍后再看')
    }
    await p.locator('.group').first().locator('.expose').click()
    await check('list')
    await p.locator('.sheet [data-task=more0]').click()
    await p.locator('.fold-steps').waitFor()
    await check('task')
    if (w === 320 || w === 720) await shot(p, 'long-' + w)
    await p.locator('.fold-steps button').click()
    await check('steps')
    if (!posture) await click(p, '关闭')
    await p.locator('.filter').first().click()
    await check('filter')
    await p.locator('.filter-menu .menu-item').nth(2).click()
    await check('filtered')
    if (w < 730 || posture) await click(p, '打开侧栏')
    await click(p, '协作助手')
    await check('agents')
    if (!posture) await p.locator('.agent').first().click()
    await check('member')
    console.log(w, 'end')
  }
  assert.deepEqual(issues, [])
} finally {
  await b.close()
}
