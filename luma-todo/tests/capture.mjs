import assert from 'node:assert/strict'
import { getBrowser, open, click, ready, btn, base } from './helpers.mjs'

const browser = await getBrowser()
const voice = '说件事，语音添加任务'
const type = '文字添加任务'
const field = (p) => p.getByLabel('想做的事', { exact: true })
const receipt = (p) => p.locator('.capture-receipt')
const own = (p) =>
  p.evaluate(() =>
    JSON.parse(localStorage.getItem('luma.focus.sample.2') || '{"tasks":[]}').tasks.filter(
      (t) => t.by === 'user',
    ),
  )
const input = async (p, text) => {
  await field(p).fill(text)
  await click(p, '记下来')
}
const speak = (p, word, final = false) =>
  p.evaluate(
    ([transcript, isFinal]) => {
      window.recognizer.onresult({ results: [{ 0: { transcript }, isFinal }] })
    },
    [word, final],
  )
const simulate = async (p) => {
  await p.addInitScript(() => {
    window.sessionCount = 0
    window.aborted = 0
    window.SpeechRecognition = class {
      start() {
        window.sessionCount++
        window.recognizer = this
        if (window.micError) this.onerror({ error: window.micError })
        else if (!window.pendingMic) this.onstart()
      }
      stop() {
        queueMicrotask(() => {
          if (window.finalWords)
            this.onresult?.({ results: [{ 0: { transcript: window.finalWords }, isFinal: true }] })
          this.onend?.()
        })
      }
      abort() {
        window.aborted++
      }
    }
  })
  await p.reload()
  await p.locator('.app').waitFor()
  await ready(p)
}
const checkWidth = async (p) => {
  await ready(p)
  const result = await p.evaluate(() => {
    const widthIssues = [
      ...document.querySelectorAll(
        '.app-header,.dock-tabs,.modal,.modal-surface,.modal-head,.capture-scroll,.voice-actions,.capture-bottom,.receipt-title,.receipt-actions,.compose-actions,.capture-heading,.record-commit,.text-well,.capture-space,.capture-facts,.capture-buttons,.receipt-steps,.view-tools',
      ),
    ]
      .filter((n) => n.clientWidth && n.scrollWidth > n.clientWidth + 1)
      .map((n) => n.className)
    const hinge = document.querySelector('.hinge')?.getBoundingClientRect()
    const sheet = document.querySelector('.capture-modal')?.getBoundingClientRect()
    if (
      hinge &&
      sheet &&
      sheet.top < hinge.bottom &&
      sheet.bottom > hinge.top &&
      sheet.left < hinge.right &&
      sheet.right > hinge.left
    )
      widthIssues.push('hinge')
    return widthIssues
  })
  assert.deepEqual(result, [])
}
try {
  {
    const { p, issues } = await open(browser, 390, 844, base, { hasTouch: true, isMobile: true })
    await simulate(p)
    assert.equal(await p.evaluate(() => window.sessionCount), 0)
    await click(p, voice)
    assert.equal(await p.evaluate(() => window.sessionCount), 1)
    assert.equal(await p.locator('.capture-heading').innerText(), 'Luma 在听')
    assert.ok(await btn(p, '说好了').isDisabled())
    await speak(p, '周五去上')
    await speak(p, '周五去上海出差')
    assert.equal(await p.locator('.voice-caption').innerText(), '周五去上海出差')
    assert.equal(await p.locator('.voice-caption mark').first().innerText(), '周五')
    assert.match(await p.locator('.live-brief').innerText(), /上海出差安排/)
    assert.equal((await own(p)).length, 0)
    await click(p, '暂停录入')
    await click(p, '继续录入')
    await speak(p, '从杭州坐高铁')
    assert.equal(await p.locator('.voice-caption').innerText(), '周五去上海出差，从杭州坐高铁')
    assert.match(await p.locator('.live-brief').innerText(), /杭州 → 上海/)
    await speak(p, '从杭州坐高铁，找会场附近的酒店，每晚不超过 800 元，不对，改成 600 元，先别订')
    const brief = await p.locator('.live-brief').innerText()
    assert.match(brief, /600/)
    assert.doesNotMatch(brief, /800/)
    assert.match(brief, /先不预订/)
    assert.match(await p.locator('.voice-caption del').innerText(), /800/)
    assert.equal((await own(p)).length, 0)
    await p.evaluate(() => (window.finalWords = '从杭州坐高铁，找会场附近的酒店，先别订'))
    await click(p, '说好了')
    await receipt(p).waitFor()
    assert.equal(await p.locator('.receipt-title h3').innerText(), '上海出差安排')
    assert.equal(await receipt(p).locator('li').count(), 3)
    assert.match(await receipt(p).innerText(), /先不预订/)
    const [task] = await own(p)
    assert.equal(task.steps[0].owner, 'user')
    assert.equal(task.goal, '周五去上海出差，从杭州坐高铁，找会场附近的酒店，先别订')
    await p.locator('.capture-modal').getByRole('button', { name: '补一句', exact: true }).click()
    assert.equal(await p.evaluate(() => window.sessionCount), 3)
    await p.evaluate(() => (window.finalWords = ''))
    await speak(p, '每晚不超过六百')
    await click(p, '改用键盘')
    assert.equal(await p.getByLabel('补充内容').inputValue(), '每晚不超过六百')
    await click(p, '补充')
    await receipt(p).waitFor()
    assert.match(await receipt(p).innerText(), /≤ ¥600/)
    const tasks = await own(p)
    assert.equal(tasks.length, 1)
    assert.equal(tasks[0].id, task.id)
    assert.equal(tasks[0].rev, task.rev + 1)
    await click(p, '交给小岚')
    await receipt(p).waitFor({ state: 'hidden' })
    assert.ok((await own(p))[0].steps.every((step) => step.owner === 'lan'))
    assert.match((await own(p))[0].goal, /先别订/)
    await p.reload()
    await p
      .locator('[data-task="' + task.id + '"]')
      .first()
      .click()
    assert.match(await p.locator('.detail-summary').innerText(), /≤ ¥600/)
    await click(p, '关闭')
    await click(p, voice)
    await speak(p, '给小林回电话')
    await p.evaluate(() => window.dispatchEvent(new Event('pagehide')))
    await btn(p, '继续录入').waitFor()
    assert.equal(await p.evaluate(() => window.aborted), 1)
    await click(p, '改用键盘')
    assert.equal(await field(p).inputValue(), '给小林回电话')
    await click(p, '关闭')
    assert.equal((await own(p)).length, 1)
    await click(p, type)
    assert.equal(await field(p).inputValue(), '给小林回电话')
    await field(p).press('Enter')
    await p.locator('.toast').filter({ hasText: '给小林回电话' }).waitFor()
    assert.equal((await own(p)).length, 2)
    assert.equal(await p.locator('dialog').count(), 0)
    await click(p, '撤销')
    assert.equal((await own(p)).length, 1)
    await click(p, voice)
    await speak(p, '买鲜花，就这些。')
    assert.equal((await own(p)).length, 1)
    await speak(p, '买鲜花，就这些。', true)
    await p.locator('.toast').filter({ hasText: '买鲜花' }).waitFor()
    assert.equal((await own(p))[0].goal, '买鲜花')
    await click(p, '撤销')
    assert.equal((await own(p)).length, 1)
    await click(p, voice)
    await speak(p, '不需要录入')
    await click(p, '关闭')
    assert.equal((await own(p)).length, 1)
    assert.equal(await p.evaluate(() => window.aborted), 3)
    assert.deepEqual(issues, [])
    await p.close()
    console.log(
      'Voice gesture, interim text, resume, final event, changes, handoff, interruption, draft and undo passed',
    )
  }
  {
    const { p, issues } = await open(browser, 420, 890)
    await simulate(p)
    await p.evaluate(() => (window.micError = 'not-allowed'))
    await click(p, voice)
    assert.match(await p.locator('.cap-notice').innerText(), /麦克风权限/)
    await field(p).fill('这句话先留下')
    await p.evaluate(() => (window.micError = 'network'))
    await click(p, '重试语音')
    assert.match(await p.locator('.cap-notice').innerText(), /连接失败/)
    assert.equal(await field(p).inputValue(), '这句话先留下')
    await p.evaluate(() => {
      window.micError = ''
      window.pendingMic = true
    })
    await click(p, '重试语音')
    await click(p, '改用键盘')
    assert.equal(await field(p).inputValue(), '这句话先留下')
    await click(p, '清空文字')
    assert.ok(await btn(p, '记下来').isDisabled())
    await p.evaluate(() => {
      window.SpeechRecognition = undefined
      window.webkitSpeechRecognition = undefined
    })
    await click(p, '改用语音')
    assert.match(await p.locator('.cap-notice').innerText(), /键盘听写/)
    await click(p, '体验语音示例')
    await click(p, '暂停录入')
    await click(p, '继续录入')
    await click(p, '说好了')
    await receipt(p).waitFor()
    assert.equal(await p.evaluate(() => window.sessionCount), 3)
    await click(p, '撤销添加')
    assert.deepEqual(await own(p), [])
    await click(p, type)
    await input(p, '帮我看看周六去杭州的高铁')
    await p.locator('.capture-ask').waitFor()
    assert.match(await p.locator('.capture-ask').innerText(), /从哪里出发/)
    await click(p, '稍后再说')
    await p.reload()
    await p.locator('.task-row').filter({ hasText: '从哪里出发' }).click()
    await p.locator('.intake-question').click()
    await p.getByLabel('补充内容').fill('上海。')
    await click(p, '补充')
    await receipt(p).waitFor()
    assert.equal(await p.locator('.capture-ask').count(), 0)
    assert.equal((await own(p)).length, 1)
    assert.equal((await own(p))[0].title, '查询上海到杭州的高铁票')
    await click(p, '关闭')
    await click(p, type)
    await field(p).fill('明天提醒我给妈妈打个电话')
    await click(p, '示例空间，切换到个人清单')
    await click(p, '记下来')
    await receipt(p).waitFor()
    assert.match(await receipt(p).innerText(), /尚未设置系统提醒/)
    await p.locator('.capture-modal').getByRole('button', { name: '补一句', exact: true }).click()
    await p.getByLabel('补充内容').fill('改到后天')
    await click(p, '补充')
    await receipt(p).waitFor()
    await click(p, '查看任务')
    await p.locator('.detail-content').waitFor()
    assert.match(await p.locator('.task-heading h2').innerText(), /后天/)
    await click(p, '关闭')
    assert.equal(await p.locator('.task-row').count(), 1)
    assert.equal((await own(p)).length, 1)
    await p.goto(base + '?capture=demo')
    await p.locator('.mode-sample').waitFor()
    assert.equal(await p.evaluate(() => window.sessionCount), 0)
    await click(p, '关闭')
    await p.reload()
    await p.locator('[data-personal=true]').waitFor()
    assert.equal(await p.locator('.task-row').count(), 1)
    assert.deepEqual(issues, [])
    await p.close()
    console.log(
      'Permission denial, offline retry, sample isolation, clarification, personal list and time correction passed',
    )
  }
  {
    const { p, issues } = await open(browser, 1220, 820)
    await p.keyboard.press('n')
    await field(p).waitFor()
    assert.ok(await field(p).evaluate((n) => n === document.activeElement))
    await field(p).fill('事'.repeat(481))
    assert.ok(await btn(p, '记下来').isDisabled())
    await field(p).press('Enter')
    assert.deepEqual(await own(p), [])
    await p.evaluate(() => {
      window.cancelled = false
      window.lumaTaskAgent = {
        organize: ({ signal }) =>
          new Promise(() => signal.addEventListener('abort', () => (window.cancelled = true))),
      }
    })
    await input(p, '整理明天的准备工作')
    await p.locator('.thinking').waitFor()
    await click(p, '关闭')
    assert.ok(await p.evaluate(() => window.cancelled))
    assert.deepEqual(await own(p), [])
    await p.evaluate(() => {
      window.calls = 0
      window.lumaTaskAgent = {
        organize: async ({ text }) => {
          window.calls++
          return {
            title: '准备明天的发布会',
            steps: ['整理资料', text],
            facts: [{ kind: 'time', text: '明天' }],
            owner: 'lan',
            suggestedOwner: 'ju',
          }
        },
      }
    })
    await click(p, type)
    await field(p).fill('核对现场名单')
    await field(p).press('Shift+Enter')
    assert.equal(await p.evaluate(() => window.calls), 0)
    await field(p).press('Enter')
    await receipt(p).waitFor()
    assert.equal(await p.evaluate(() => window.calls), 1)
    assert.equal((await own(p))[0].steps[0].owner, 'user')
    await btn(p, '交给阿舟').waitFor()
    await click(p, '撤销添加')
    await p.evaluate(
      () =>
        (window.lumaTaskAgent = {
          organize: async () => {
            throw Error('offline')
          },
        }),
    )
    await click(p, type)
    await input(p, '买牛奶')
    await receipt(p).waitFor()
    assert.match(await receipt(p).innerText(), /本地规则/)
    await click(p, '撤销添加')
    assert.deepEqual(issues, [])
    await p.close()
    console.log('Agent adapter, cancellation, fallback, oversize and keyboard submission passed')
  }
  for (const [w, h, posture] of [
    [320, 568],
    [390, 844],
    [596, 674, 'book'],
    [720, 810, 'book'],
    [840, 780, 'table'],
    [768, 1024],
    [1440, 960],
  ]) {
    const { p, issues } = await open(browser, w, h, base, { colorScheme: 'dark' })
    if (posture) {
      await p.addInitScript((v) => (window.__POSTURE__ = v), posture)
      await p.reload()
      await p.locator('.second').waitFor()
    }
    await checkWidth(p)
    await click(p, type)
    await checkWidth(p)
    await click(p, '体验语音示例')
    await checkWidth(p)
    await click(p, '说好了')
    await receipt(p).waitFor()
    await checkWidth(p)
    await p.locator('.capture-modal').getByRole('button', { name: '补一句', exact: true }).click()
    await checkWidth(p)
    assert.match(await p.locator('.follow-context').innerText(), /改成 600 元/)
    await p.getByLabel('补充内容').fill('预算改成八百元')
    assert.match(await p.locator('.agent-revision').innerText(), /600.*800/)
    await click(p, '补充')
    await receipt(p).waitFor()
    assert.match(await receipt(p).innerText(), /¥800/)
    assert.match(await receipt(p).innerText(), /预算改成八百元/)
    await click(p, '撤销本次补充')
    await p.locator('.capture-receipt .revised').waitFor({ state: 'hidden' })
    assert.match(await receipt(p).innerText(), /¥600/)
    assert.equal((await own(p))[0].utterances.length, 1)
    await checkWidth(p)
    assert.deepEqual(issues, [])
    await p.close()
  }
  console.log('Small phone, book, table, tablet and desktop geometry passed')
} finally {
  await browser.close()
}
