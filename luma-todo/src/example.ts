import { apply, blank, getTask } from './state'
import type { Input, Category, Face } from './state'

export function sampleBoard() {
  let b = blank()
  const change = (op: string, values: Input) => {
    b = apply(b, { op, values }, new Date(Date.UTC(2026, 11, 6, 2, 0, b.version * 70)).toISOString())
  }
  const people: [string, string, string, Face][] = [
    ['lan', '小岚', '出行规划', 'bird'],
    ['mo', '墨墨', '调研分析', 'cat'],
    ['he', '一禾', '财务整理', 'sprout'],
    ['ju', '阿舟', '日程与文档', 'octopus'],
  ]
  people.forEach(([agent, name, role, face]) => change('team_join', { agent, name, role, face }))
  function add(
    task: string,
    title: string,
    goal: string,
    icon: Category,
    steps: [string, string, string?, boolean?][],
  ) {
    const plan = steps.map(([name, owner, , parallel], i) => ({
      title: name,
      owner,
      ...(parallel
        ? { after: i >= 2 ? ['s' + (i - 1)] : [] }
        : steps[i - 1]?.[3]
          ? { after: ['s' + (i - 1), 's' + i] }
          : {}),
    }))
    change('task_create', { agent: steps[0][1], task, title, goal, icon, steps: plan })
    const update = (n: number, action: string, text?: string) => {
      const s = getTask(b, task).steps[n - 1]
      change('step_update', { agent: s.owner, task, step: s.id, rev: s.rev, action, text })
    }
    steps.forEach(([, , result], i) => {
      if (result) {
        update(i + 1, 'start')
        update(i + 1, 'complete', result)
      }
    })
    return update
  }

  add('notes', '产品评审会纪要', '汇总本次讨论决定和接下来需要跟进的事项。', 'document', [
    ['梳理讨论记录', 'ju', '整理了 8 个议题和 3 项待确认问题。'],
    ['核对结论', 'mo', '确认先优化搜索和新用户引导。'],
    [
      '输出纪要',
      'ju',
      '本轮先改进搜索和首次使用体验。下次评审对比新手任务完成率，再决定是否扩展快捷入口。',
    ],
  ])
  add('walks', '周末散步路线', '找一条轻松的半日散步路线。', 'travel', [
    ['比较交通方式', 'lan', '地铁站旁的河畔步道最方便。'],
    ['确认休息点', 'lan', '沿途有两处树荫和一家咖啡店。'],
    ['整理路线', 'lan', '从地铁站步行到河边，沿绿道走 2.6 公里，到老桥附近喝杯咖啡后折返。'],
  ])
  add('bills', '上月订阅支出', '核对个人订阅费用，留意自动续订。', 'money', [
    ['归类账单', 'he', '有 4 项按月订阅。'],
    ['统计费用', 'he', '每月共计 128 元，其中云存储 30 元、音乐 18 元、设计工具 68 元、阅读 12 元。'],
  ])
  const invoice = add(
    'invoice',
    '酒店发票补开',
    '取得上次出差遗漏的住宿发票，核对抬头后收进报销资料。',
    'receipt',
    [
      ['查找住宿订单', 'lan', '已经确认入住日期与订单号。'],
      ['提交补开申请', 'he', '已向酒店财务提供订单信息和发票抬头。'],
      ['收取电子发票', 'he'],
      ['核对并归档', 'he'],
    ],
  )
  invoice(3, 'start')
  invoice(3, 'wait', '等待酒店回传电子发票，收到后核对抬头')
  const meeting = add(
    'meeting',
    '下周会议安排',
    '找出双方都方便的会议时间，避开午休和已有会议。',
    'meeting',
    [
      ['收集参会人时间', 'ju', '已整理 5 位参会人的空闲时段。'],
      ['比对空闲时间', 'ju'],
      ['整理会议建议', 'ju'],
    ],
  )
  meeting(2, 'start', '正在比对 5 位参会人的空闲时段')
  const slides = add(
    'slides',
    '客户提案演示稿',
    '整理一份适合首次沟通的提案，用具体案例说明合作方向。',
    'slides',
    [
      ['整理客户需求', 'ju', '重点是缩短交付周期，简化跨团队沟通。'],
      ['梳理提案结构', 'ju', '按客户目标、合作方式、案例和报价四部分展开。'],
      ['挑选案例', 'mo', '选出两份相似规模的案例。'],
      ['撰写方案和报价说明', 'ju', '已经完成方案与报价说明的初稿。'],
      ['调整版式', 'ju'],
      ['交叉核对数据', 'mo', undefined, true],
      ['输出演示稿', 'ju'],
    ],
  )
  slides(5, 'start', '正在统一 12 页演示稿的图表和版式')
  slides(6, 'start', '正在核对案例里的关键数据')
  const expense = add(
    'expenses',
    '本月费用报销',
    '核对本月可报销的支出，整理票据和明细，提交前先发给我确认。',
    'money',
    [
      ['收集票据', 'he', '找到本月 18 张发票。'],
      ['核对抬头与税号', 'he', '18 张发票抬头正确。'],
      ['匹配交易记录', 'he'],
      ['分类汇总', 'he'],
      ['生成报销清单', 'he'],
    ],
  )
  expense(3, 'start', '正在核对 18 张发票与支付记录')
  const report = add(
    'briefing',
    '本周行业简报',
    '整理本周值得关注的行业动态，附上原始来源，控制在一页内。',
    'report',
    [
      ['收集公开资料', 'mo', '从 8 个来源收集了 32 篇报道。'],
      ['去掉重复报道', 'mo', '合并了同一事件的转载和重复报道。'],
      ['筛选重要动态', 'mo', '选出 12 条与本周业务相关的动态。'],
      ['提炼核心观点', 'mo'],
      ['核对引用来源', 'mo'],
      ['整理成一页简报', 'mo'],
    ],
  )
  report(4, 'start', '正在提炼 12 条行业动态的核心观点')
  const ride = add(
    'hangzhou',
    '杭州出差安排',
    '为上午的客户会面安排高铁和市内交通，预留足够的准备时间。',
    'travel',
    [
      ['核对会议地点', 'lan', '会议在杭州钱江新城，10:30 开始。'],
      ['比较高铁班次', 'lan', '两趟车票价相同，分别在 08:20 和 08:45 出发。'],
      ['确认出发时间', 'lan'],
      ['规划车站到会场的路线', 'lan'],
      ['整理行程单', 'lan'],
    ],
  )
  ride(3, 'start')
  change('ask_user', {
    agent: 'lan',
    task: 'hangzhou',
    step: 's3',
    rev: 2,
    question: '去杭州，选哪趟高铁？',
    context: '小岚建议乘 08:20 这班，预计提前 40 分钟到达会场。',
    options: [
      {
        label: '选 08:20',
        detail: '09:20 到杭州东站，预计 09:50 抵达会场，有时间做会前准备。',
        recommended: true,
      },
      { label: '选 08:45', detail: '可以晚些出门，预计 10:15 到会场，留有 15 分钟余量。' },
    ],
  })
  return b
}
