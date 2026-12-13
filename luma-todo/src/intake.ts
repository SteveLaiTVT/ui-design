import type { Person, TaskFact as Fact } from './state'

export type TaskOutline = {
  title: string
  steps: string[]
  facts: Fact[]
  question?: string
  suggestedOwner?: string
}
export type FollowUp = { previous: TaskOutline; question?: string; reply: string; utterances: string[] }
export type TaskAgent = {
  preview?: TaskAgent['organize']
  organize: (input: {
    text: string
    people: { id: string; name: string; role: string }[]
    followUp?: FollowUp
    locale: string
    signal: AbortSignal
  }) => Promise<TaskOutline>
}

declare global {
  interface Window {
    lumaTaskAgent?: TaskAgent
  }
}

export const sampleLine =
  '下周五去上海出差，从杭州坐高铁，帮我找会场附近的酒店，每晚不超过 600 元，先别订。'
export const maxInput = 480

const datePart =
  /(?:(?:大后天|今天|明天|后天|今晚|明早|明晚|本周末|这周末|下周末|这个周末|周末|(?:本|这|下下|下|上)?(?:周|星期|礼拜)[一二三四五六日天]|(?:本|这|下下|下|上)(?:周|星期|礼拜)|下个月|上个月|本月|这个月|下月|上月|月底|月初|(?:\d{1,2}|[一二三四五六七八九十]{1,3})月(?:\d{1,2}|[一二三四五六七八九十]{1,3})[号日]|(?:\d{1,2}|[一二三四五六七八九十]{1,3})[号日])\s*(?:早上|早晨|上午|中午|下午|傍晚|晚上|下班后?)?|早上|下午|晚上|上午|下班后?|中午|傍晚|明天下班后?)\s*(?:(?:[一二两三四五六七八九十]{1,3}|\d{1,2})\s*(?:点|时)(?:半|\d{1,2}分?)?|\d{1,2}[:：]\d{2})?(?:以前|之前|以后|前|后)?|(?:[一二两三四五六七八九十]{1,3}|\d{1,2})点(?:半|\d{1,2}分?)?(?:前|后)?|\d{1,2}[:：]\d{2}/u
const beginning =
  /^(?:麻烦你|麻烦|请你|请|帮我(?:把|做个|做一份)?|帮忙|记得|记一下|提醒我|到时提醒我|给我|想要|我想(?:要)?|我打算|我需要|我要|我得|安排一下|嗯+|那个|就是|呃+|哦+|好的)[，、,。 ]*/u
const cleanup = (s: string) => s.replace(/^[，、,。；;：:!\s]+|[，、,。；;：:!\s？?]+$/gu, '').trim()
const cut = (s: string, length: number) =>
  s.length <= length
    ? s
    : Array.from(s.slice(0, length - 1).replace(/[\uD800-\uDBFF]$/, '')).join('') + '…'
const tidy = (s: string) => {
  let t = cleanup(s)
  for (let i = 0; i < 6; i++) t = t.replace(beginning, '')
  return cleanup(t).replace(/(?:一下|一下子|就行|吧|哦|啦)$/u, '')
}
const numberWords: Record<string, number> = {
  零: 0,
  一: 1,
  二: 2,
  两: 2,
  三: 3,
  四: 4,
  五: 5,
  六: 6,
  七: 7,
  八: 8,
  九: 9,
}
const units: Record<string, number> = { 十: 10, 百: 100, 千: 1000, 万: 10000 }
function amount(text: string) {
  if (/^\d/.test(text)) return text
  if (!/[十百千万]/.test(text))
    return text
      .split('')
      .map((x) => numberWords[x])
      .join('')
  const short = text.match(/([百千万])([一二两三四五六七八九])$/)
  if (short) text += short[1] === '万' ? '千' : short[1] === '千' ? '百' : '十'
  let sum = 0,
    part = 0,
    n = 0
  for (const char of text) {
    if (char in numberWords) n = numberWords[char]
    else if (char === '万') {
      sum += (part + n || 1) * 10000
      part = 0
      n = 0
    } else if (units[char]) {
      part += (n || 1) * units[char]
      n = 0
    }
  }
  return String(sum + part + n)
}
const moneyPart =
  /(?:每晚|一晚|预算|价格|费用|人均|总共|房费|住宿费|总价|不超过|别超过|控制在|最多|上限|[¥￥])\s*(?:(?:每晚|一晚|不超过|别超过|控制在|最多|大概|大约|改为|改到|调整到|改成|是|为|在|就|不高于|[¥￥])\s*){0,4}(\d{1,8}(?:\.\d+)?|[零一二两三四五六七八九十百千万]{1,9})\s*(?:元|块钱?|人民币)?(?:以内|左右|以下|上下)?/gu
function budgetOf(raw: string) {
  const hit = [...raw.matchAll(moneyPart)].at(-1)
  const other = raw.match(
    /(\d{1,8}|[一二两三四五六七八九十百千万]{2,9})\s*(?:元|块钱?)?\s*(?:以内|左右|以下|上下|一晚|每晚)/u,
  )
  const found = hit || other
  if (!found) return
  const unitsText = /美金|美元/.test(raw) ? '$' : /台币|臺幣|台幣|NT\$/i.test(raw) ? 'NT$' : '¥'
  const value = amount(found[1])
  const per = /每晚|一晚|每夜/.test(raw) ? ' / 晚' : /人均/.test(raw) ? ' / 人' : ''
  const limit = /不超过|别超过|最多|不高于|以内|以下|上限/.test(found[0])
  const approx = /上下|左右|大概|大约/.test(found[0])
  return (limit ? '≤ ' : approx ? '约 ' : '') + unitsText + value + per
}

const filterWord =
  /^(?:先别|先不|不要|不需要|别|注意|希望|尽量|最好|只要|只需|计划在|预算|每晚|每人|费用|不能|不用|优先|控制在|不超过|不用急|人均|暂不|要求|限制)/u
const travelWord = /出差|差旅|行程|旅行|旅游|游玩|高铁|车票|机票|航班|酒店|住宿|民宿|火车票|动车/u
const rideWord = /高铁|火车|动车|机票|航班|飞机|车票/u
const stayWord = /酒店|住宿|民宿|宾馆|住在/u
const restrictWord =
  /(?:先别|先不要|不要|先不|不用|暂不|不需要|别)(?:帮我|直接|真的|着急)?(?:帮我)?(?:预订|订|买|下单|付款|支付|预定|购买)|(?:先|只)(?:做)?(?:比较|对比|查价|看看|列出)(?:一下)?(?:方案|价格)?就好/u
const endCity =
  '(?:出发|出差|的|开会|办事|工作|旅游|玩|旅行|拜访|见|参加|坐|高铁|动车|火车|机票|航班|酒店|附近|中心|两天|三天|一天|[，,。、；;\\s！?？]|$)'
function routeOf(input: string) {
  const raw = input
    .replace(new RegExp(datePart.source, 'gu'), ' ')
    .replace(
      /(?:帮我|请|查一下|看一下|查查|看看|查询|查找|查|对比|比较|帮忙|看|预订|预定|订|一张|两张|买张|买|一趟)/gu,
      ' ',
    )
  const city = (s: string | undefined) =>
    s &&
    s.length >= 2 &&
    !/^(?:一张|一下|一个|一次|这周|明天|那里|这边|哪儿|附近|公司|高铁|动车|时间|早上|下午|上午|酒店|预算|哪里|会场|火车|机场|出发|时候|目的地|旅行|开会|帮我|先不|晚点|不想|的话|还是|先别|看看|开车|参加|拿|还要|做|改签|大概)/u.test(
      s,
    ) &&
    !datePart.test(s)
      ? s
      : undefined
  const last = (pattern: RegExp) => city([...raw.matchAll(pattern)].at(-1)?.[1])
  const from =
    last(/(?:从|出发地[为是：:]?)([\u4e00-\u9fff]{2,6}?)(?=到|去|前往|飞|出发|坐|乘|[，,。；;\s]|$)/gu) ||
    last(
      /(?:^|[，,。；;\s])([\u4e00-\u9fff]{2,5}?)(?=出发|到[\u4e00-\u9fff]{2,6}(?:的|[，,。；;\s]|$))/gu,
    )
  const dest =
    last(
      new RegExp(
        '(?:前往|飞往|飞到|去|到|目的地[是为：:]?|改去)([\\u4e00-\\u9fff]{2,6}?)(?=' + endCity + ')',
        'gu',
      ),
    ) || last(/(?:^|[，,。；;\s])([\u4e00-\u9fff]{2,5}?)(?=出差|之旅)/gu)
  return { from: from !== dest ? from : undefined, dest }
}
function explicitActions(raw: string) {
  const fragments = raw.split(
    /(?:然后|最后|接下来|顺便|接着|之后再|并且|再帮我|[。！？!；;，,\n]|(?:^|[\s，,])(?:第[一二三四五六七八九十]+(?:步)?[、，,：:]?|\d+[.)、]))+/u,
  )
  const actions = fragments
    .map((x) => tidy(x).replace(/^(?:我先|先把|先|再把|再|并|同时|另外|还要|把)/u, ''))
    .filter(
      (x) =>
        x.length > 1 &&
        x.length <= 96 &&
        !filterWord.test(x) &&
        !/^(?:嗯+|好的|好|谢谢|辛苦了|对了|还有|就这样)$/u.test(x),
    )
  return [...new Set(actions)]
}
function suggest(people: Person[], raw: string, role?: RegExp) {
  if (/自己(?:来|做|处理|负责)|不用助手|我来做|别交给/.test(raw)) return
  const named = people.find(
    (p) =>
      raw.includes(p.name) &&
      ['让', '交给', '请', '找', '由'].some((verb) => raw.includes(verb + p.name)),
  )
  return named?.id || (role ? people.find((p) => role.test(p.role))?.id : undefined)
}
const simplified = Object.fromEntries(
  '幫帮 週周 發发 處处 訂订 預预 間间 價价 錢钱 機机 鐵铁 報报 銷销 議议 約约 務务 點点 號号 開开 幾几 臺台 萬万 準准 備备 詢询 遊游 規规 劃划 時时 變变 讓让 過过 單单 從从 買买 會会 廣广 門门 樂乐 張张 這这 條条 給给 總总 遲迟 別别 資资 請请 見见'
    .split(' ')
    .map((pair) => [pair[0], pair[1]]),
)
const simplify = (text: string) => Array.from(text, (c) => simplified[c] || c).join('')
function normalizeInput(text: string) {
  return cleanup(simplify(text.replace(/[\t ]+/g, ' ')))
}
const restrictedAction =
  /(?:先不要|先不|先别|不要|暂不|不能|别)(?:自动|直接|马上|帮我)?(发给|发出|发送|发邀请|提交|联系|通知|付款|支付|转账|下单|发布|分享|邀请|执行|购买|买)/u
const importantPhrase =
  /(?:会场|公司|地铁站|机场|高铁站|客户公司|展馆|场馆|西湖)(?:附近|周边|旁边)|(?:产品|项目|方案|设计|需求)?(?:评审会|周会|复盘会|讨论会)|(?:按)(?:项目|日期|客户|类型|用途)(?:分类|整理)?|(?:高铁|航班|机票|火车票)|(?:重点看|重点是|最看重|特别在意|更在意|最好|只要|只需|务必|必须|一定要|最重要的是)[^，。！？；,;\n]{1,16}/u
const revisedMoney =
  /(?:改成|换成|改到|改为|还是)\s*[零一二两三四五六七八九十百千万0-9]+(?:\.\d+)?\s*(?:元|块|以内)/u
const highlightPattern = new RegExp(
  [datePart, moneyPart, revisedMoney, restrictedAction, restrictWord, importantPhrase]
    .map((r) => r.source)
    .join('|'),
  'gu',
)
export function transcriptParts(raw: string) {
  const chunks: { text: string; highlight: boolean; superseded?: boolean }[] = []
  let offset = 0
  const spoken = simplify(raw.slice(0, maxInput))
  const places = travelWord.test(spoken) ? Object.values(routeOf(spoken)).filter(Boolean) : []
  const markers = places.length
    ? new RegExp(highlightPattern.source + '|' + places.join('|'), 'gu')
    : highlightPattern
  for (const match of spoken.matchAll(markers)) {
    if (match.index > offset) chunks.push({ text: raw.slice(offset, match.index), highlight: false })
    offset = match.index + match[0].trimEnd().length
    const value = raw.slice(match.index, offset)
    const next = spoken.slice(offset).replace(/^[，,。 ]+(?:不对[，, ]*)?/u, '')
    const obsolete =
      (!!budgetOf(match[0]) && next.match(revisedMoney)?.index === 0) ||
      (datePart.test(match[0]) &&
        /^(?:改到|换到|改成|改为|推到|挪到)\s*/.test(next) &&
        next.replace(/^(?:改到|换到|改成|改为|推到|挪到)\s*/, '').match(datePart)?.index === 0)
    chunks.push({ text: value, highlight: !obsolete, superseded: obsolete })
  }
  if (offset < raw.length) chunks.push({ text: raw.slice(offset), highlight: false })
  return chunks
}
function timing(text: string) {
  const initial = text.match(datePart)?.[0].trim()
  const correction = [
    ...text.matchAll(/(?:改到|改成|换成|换到|改为|改在|推到|不对|还是|挪到|改一下时间)[，, ]*/gu),
  ]
    .map((m) => text.slice(m.index + m[0].length).match(datePart))
    .filter((m) => m?.index === 0)
    .at(-1)?.[0]
    .trim()
  const day = initial?.match(
    /^(?:今天|明天|后天|(?:下下|上|下|本|这)?(?:周|星期)[一二三四五六日天])/u,
  )?.[0]
  const date =
    correction &&
    day &&
    /^(?:早上|中午|上午|下午|晚上|傍晚|[一二两三四五六七八九十0-9]+点)/.test(correction)
      ? day + correction
      : correction || initial
  if (!date) return
  const range = text.match(
    /(?:早上|上午|中午|下午|晚上|傍晚)(?:[一二两三四五六七八九十\d]{1,3}点(?:半|\d{1,2}分?)?前?)?(?:到达?|出发|返回|离开)(?=[，。；,;\s]|$)/u,
  )?.[0]
  if (range && !/(?:早|上午|中午|下午|晚|点|时|:|：)/.test(date)) return date + range
  return date
}
export function organize(raw: string, people: Person[] = []): TaskOutline {
  const text = normalizeInput(raw).replace(
    /(每晚|预算|价格|房费|不超过)([^，,。；;]{0,16}?)([零一二三四五六七八九十百千万0-9]+)\s*(元|块)?[，,。 ]+(?:不对[，, ]*)?(?:改成|换成|改到|改为|还是)\s*([零一二三四五六七八九十百千万0-9]+)(?=元|块|以内|[，。\s]|$)/gu,
    '$1$2$5',
  )
  const when = timing(text)
  const money = budgetOf(text)
  const facts: Fact[] = []
  if (when) facts.push({ kind: 'time', text: when })
  let title =
    tidy(
      text
        .split(/[，,。！!？?；;\n]/u)
        .map(tidy)
        .find((x) => x && x !== when && !filterWord.test(x)) || text,
    ) || text
  let steps: string[] = []
  let question: string | undefined
  let role: RegExp | undefined
  const parts = explicitActions(text)
  const cost = /报销|发票|账单|记账|对账|收支|财务|费用明细|开支|预算表/.test(text)
  const travel =
    travelWord.test(text) &&
    !cost &&
    !/酒店评价|行业报告|调研报告|取消|改签|退订|退票|退款|退掉|退房|退回|面试酒店/.test(text)
  const meeting =
    /开(?:个|一场|一次)?会|会议|评审会|周会|约个会|约会时间|沟通会|项目复盘会|讨论会|见面|碰头会|面试安排/.test(
      text,
    )
  if (travel) {
    const { from, dest } = routeOf(text)
    if (dest) facts.push({ kind: 'route', text: from ? from + ' → ' + dest : dest })
    const ride = rideWord.test(text)
    const stay =
      stayWord.test(text) && !/不用(?:订)?酒店|不(?:需要|用)住宿|不住酒店|不要(?:订)?酒店/.test(text)
    const type = /高铁|动车/.test(text)
      ? '高铁'
      : /航班|机票|飞机/.test(text)
        ? '航班'
        : /火车/.test(text)
          ? '火车'
          : '车票'
    const stayType = text.includes('民宿') ? '民宿' : '酒店'
    const place = dest || ''
    const destination = dest ? (from ? from + '到' : '去') + dest : ''
    const near = text.match(
      /(?:会场|场馆|展馆|公司|海边|地铁站|市中心|机场|车站|客户公司|西湖|景区|高铁站)(?:附近|旁边|周边|边|近)?/u,
    )?.[0]
    const area = near ? near.replace(/(?<!附)近$/u, '附近') : place
    const noBook = restrictWord.test(text)
    const work = /出差|差旅/.test(text)
    const trip = work || /旅行|旅游|行程|游玩/.test(text) || (ride && stay)
    const family = text.match(/(?:给|带|陪)(父母|爸爸妈妈|爸妈|家人|孩子|小朋友|妈妈|爸爸)/u)?.[1]
    if (trip) title = (family || '') + place + (work ? '出差安排' : '行程规划')
    else if (ride)
      title =
        (!noBook && /订|买|预定/.test(text) ? '预订' : '查询') +
        (destination ? destination + '的' : '') +
        (type === '高铁' || type === '火车'
          ? type + '票'
          : type === '航班' && text.includes('机票')
            ? '机票'
            : type)
    else if (stay)
      title = (!noBook && /订|预定/.test(text) ? '预订' : '查找') + (area ? area + '的' : '') + stayType
    if (trip || ride || stay) role = /出行|差旅|行程|路线|交通|旅行|旅游/
    if (ride) steps.push('比较' + type + (type === '航班' ? '时间与价格' : '班次和票价'))
    if (stay) steps.push('筛选' + (area ? area + '的' : '') + stayType)
    if (ride && stay) steps.push('汇总交通和住宿方案')
    else if (trip && !ride && !stay && /规划|计划|安排|攻略|做份|看看|推荐|制定/.test(text))
      steps = ['确认行程需求与出行方式', '整理' + place + '行程建议']
    if (ride && dest && !from && /查|帮|安排|订|买|预定|对比|比较|看看|看下|推荐/.test(text))
      question = '从哪里出发？'
    else if ((ride || stay) && !dest && !near && !/取|退|取消|修改/.test(text))
      question = '目的地是哪里？'
    if (noBook) facts.push({ kind: 'note', text: '先不预订' })
  } else if (cost) {
    role = /财务|票据|记账|报销|账单/
    const billing = /报销/.test(text)
    const invoice = /发票/.test(text)
    const doc = invoice ? '发票' : text.includes('账单') ? '账单' : '费用'
    const period = when && /^(?:本月|本周|这周|这个月|上月|上个月|上周)$/.test(when) ? when : ''
    if (billing || invoice || /整理|统计|归类|明细|核对|分类|汇总/.test(text)) {
      title = period + (billing ? (invoice ? '发票报销' : '费用报销') : doc + '整理')
      const category = text.match(
        /按(项目|日期|月份|客户|类别|类型|部门|用途|金额)(?:来)?(?:分|归|整|汇)?/u,
      )?.[1]
      steps = [
        category ? '按' + category + '整理' + doc : '收集并分类' + doc,
        '核对金额和重复项目',
        billing ? '生成报销明细' : '汇总分类明细',
      ]
      if (!/整理|帮|核对|统计|归类|报销单|分类|汇总|清单|明细|处理/.test(text) && parts.length < 2) {
        steps = []
        title = tidy(text)
      }
    }
  } else if (meeting) {
    role = /日程|会议|文档|行政|安排/
    const topic =
      text.match(
        /(?:产品|设计|项目|需求|方案|季度|月度|团队|客户|部门|技术|研发|销售)?(?:评审会|讨论会|复盘会|周会|沟通会|碰头会|会议|见面)/u,
      )?.[0] || '会议'
    if (/纪要|记录|结论/.test(text) && !/预约|安排|预订|订个|约个/.test(text)) {
      title = topic + '纪要'
      steps = ['梳理讨论内容', '提取决定和待办', '整理会议纪要']
    } else if (/安排|约|组织|准备|协调|帮|通知/.test(text)) {
      const invitee = text.match(
        /(?:跟|与|和|邀请|约上|约|参会人是)([^，。“”\s,]{1,16}?)(?=的?(?:会议|产品评审会|评审会|周会|讨论会)|开|约|在|一起|讨论|碰|见面|参加|聊|[，。,]|$)/u,
      )?.[1]
      const participants =
        invitee &&
        !/^(?:个|一[场个次]|一下|时间|会议)|(?:评审会|周会|会议|讨论会)$/.test(invitee) &&
        !datePart.test(invitee)
          ? invitee
          : undefined
      title = (participants && topic === '会议' ? '与' + participants + '的' : '') + topic + '安排'
      const where = text.match(/(?:在|地点是|地点为)([\w\u4e00-\u9fa5]{1,10}会议室)/u)?.[1]
      if (where) facts.push({ kind: 'note', text: where })
      steps = [
        participants ? '核对' + participants + '的空闲时间' : '确认参会人和可用时间',
        /会议室/.test(text) ? '检查会议室是否可用' : '整理会议议题',
        '拟好会议邀请，等你确认',
      ]
      if (!participants && !/团队|同事|同学|大家|家人|客户|部门|参会|名单|全员|负责|老板|我来/.test(text))
        question = '想邀请谁参加？'
    }
  } else if (/调研|竞品|行业|报告|简报|分析|对比|比较/.test(text)) {
    role = /调研|分析|资料|研究/
    if (/调研|竞品|分析|报告|简报/.test(text) && /帮|准备|出一份|制作|生成|做|整理|写/.test(text)) {
      title =
        cleanup(
          title
            .replace(/^(?:做|写|出|整理|准备)?(?:一份|个|一个)?/u, '')
            .replace(/^(?:关于)/u, '')
            .replace(/的(?=分析报告|调研报告|简报)/u, ''),
        ) || title
      steps = ['收集并核实资料', '提炼关键数据与差异', '整理结论和建议']
    }
  } else if (/邮件|合同|文档|资料|演示稿|PPT|演讲稿|幻灯片/i.test(text)) {
    role = /文档|写作|日程|行政/
    if (/演示稿|PPT|幻灯片/i.test(text) && /准备|帮|做|整理|制作|生成/.test(text)) {
      steps = ['梳理要点和素材', '安排页面结构', '制作并检查演示稿']
    }
  }
  const focus = text.match(
    /(?:最重要的是|最看重|特别在意|更在意|重点看|重点是|优先考虑)([^，。！？；,;\n]{1,24})/u,
  )?.[1]
  if (!travel && !cost && /(?:对比|比较|挑选|挑|推荐|选购)/.test(text) && !meeting) {
    const object = text.match(/(?:对比|比较|挑选|挑|推荐|选购)([^，。！？；,;\n]{2,23})/u)?.[1]
    if (object && !/报告|调研|分析/.test(object)) {
      const person = text.match(/(?:给|帮|为)(爸妈|父母|妈妈|爸爸|家人|老人|孩子|小朋友|同事|朋友)/u)?.[1]
      title = (person ? '给' + person : '') + (/对比|比较/.test(text) ? '对比' : '挑选') + object
      role = /调研|分析|资料|研究/
      if (focus || money)
        steps = [
          money ? '筛选预算内的选项' : '整理符合要求的选项',
          focus ? '对比' + focus.replace(/要大/g, '尺寸').replace(/要好/g, '表现') : '比较价格和主要差异',
        ]
    }
  }
  if (money) facts.push({ kind: 'budget', text: money })
  const restraint = text.match(restrictedAction)?.[1]
  if (
    restraint &&
    !(
      /买|购买|下单|付款|支付/.test(restraint) &&
      facts.some((f) => f.kind === 'note' && f.text === '先不预订')
    )
  )
    facts.push({
      kind: 'note',
      text: '先不' + (/发给|发出/.test(restraint) ? '发送' : restraint === '买' ? '购买' : restraint),
    })
  for (const match of text.matchAll(
    /(?:重点看|重点是|最看重|特别在意|更在意|最好|只要|只需|务必|必须|一定要|最重要的是|不要|别忘了|别太|尽量|优先|不能)[^，。！？；,;\n]{1,26}/gu,
  )) {
    const value = match[0].trim()
    if (
      facts.length < 5 &&
      !restrictedAction.test(value) &&
      !restrictWord.test(value) &&
      !facts.some((f) => f.text === value)
    )
      facts.push({ kind: 'note', text: value })
  }
  const direct = parts.filter(
    (x) => x !== when && !/^(?:从|在|时间|下周|明天|还有|帮我|每晚|地点|尽量|预算|备注)/.test(x),
  )
  const namedItems = text.match(
    /(?:去)?(超市|市场|菜场|便利店)?(?:采购|购买|买(?:点|一些|一下)?)([^，,。；;\n]+[、][^，,。；;\n]+)/u,
  )
  if (namedItems && !role && !travel) {
    const list = namedItems[2]
      .split(/、|以及|还有|和|跟/u)
      .map(tidy)
      .filter(Boolean)
    if (list.length >= 3 && list.length <= 18 && list.every((s) => s.length < 20)) {
      title = (namedItems[1] || '日常') + '采购'
      steps = list
    }
  }
  const sequenced = /(?:先.+(?:再|然后|最后)|然后|最后|接着|首先|第一步|第二步|[；;\n])/.test(text)
  if (sequenced && direct.length > 1) {
    const planned = direct.filter((x) => !filterWord.test(x) && x.length > 1)
    if (planned.length >= 2) {
      const isGoal =
        planned.length >= 3 &&
        !/^(?:先|首先)/.test(text) &&
        (/计划|项目|准备|安排|出差|组织|策划|复盘|处理/.test(planned[0]) ||
          /^[^，,。；;\n]+[，,。；;\n]\s*(?:先|第一步)/.test(text))
      steps = (isGoal ? planned.slice(1) : planned).slice(0, 12)
      if (!isGoal && title === planned[0] && !role && title.length < 30)
        title = planned.slice(0, 2).join('、')
    }
  }
  if (
    !steps.length &&
    parts.length > 1 &&
    direct.length > 1 &&
    !role &&
    /^[^，,\n。]{1,48}[，,。]/.test(text)
  ) {
    const actionable = direct.filter((x) =>
      /^(?:取|拿|买|带|接|寄|还|订|看|找|确认|联系|发|给|查|准备|整理|核对|安排|去|写|做|收集|对比|统计|清洗|汇总|列出|打印|修改|清理|提交)/.test(
        x,
      ),
    )
    if (actionable.length >= 2) {
      steps = actionable
      title = actionable.slice(0, 2).join('、')
    }
  }
  if (steps.length === 1) steps = []
  if (
    !role &&
    !travel &&
    steps.length === 0 &&
    text.length <= 46 &&
    parts.length >= 2 &&
    !/改到|改成|改为|换成|换到|改在|推到/.test(text)
  )
    title = tidy(text) || text
  if (
    !steps.length &&
    !question &&
    when &&
    !title.includes(when) &&
    text.startsWith(when) &&
    title.length + when.length < 40
  )
    title = when + title
  if (!steps.length && when) {
    title = title.replace(/提醒我|帮我/g, '')
    const oldTime = text.match(datePart)?.[0].trim()
    if (oldTime && oldTime !== when) title = title.replace(oldTime, when)
  }
  if (
    !question &&
    /^(?:那件事|这个事|那个事|这个|那个|安排一下|处理一下|弄一下|搞一下|帮个忙|有个事|有件事)$/u.test(
      title,
    )
  )
    question = '具体想让我帮你做什么？'
  if (!title) title = text || '新任务'
  return {
    title: cut(title, 48),
    facts,
    steps: steps.map((x) => cut(x, 96)),
    suggestedOwner: suggest(people, text, role),
    question,
  }
}
const plain = (x: unknown, max: number): x is string =>
  typeof x === 'string' && !!x.trim() && x.length <= max && !/[\u0000-\u001f\u007f]/.test(x)
export function validOutline(input: unknown, people: Person[]): TaskOutline {
  if (!input || typeof input !== 'object') throw Error('无法读取任务')
  const data = input as Partial<TaskOutline>
  if (
    !plain(data.title, 88) ||
    !Array.isArray(data.steps) ||
    data.steps.length > 30 ||
    !data.steps.every((x) => plain(x, 96))
  )
    throw Error('请核对任务内容')
  const facts = Array.isArray(data.facts)
    ? data.facts
        .filter(
          (f) =>
            f &&
            typeof f === 'object' &&
            ['time', 'budget', 'route', 'note'].includes(f.kind) &&
            plain(f.text, 48),
        )
        .slice(0, 5)
    : []
  return {
    title: data.title.trim(),
    steps: data.steps.map((x) => x.trim()),
    facts,
    question: plain(data.question, 100) ? data.question : undefined,
    suggestedOwner: people.some((p) => p.id === data.suggestedOwner) ? data.suggestedOwner : undefined,
  }
}
export async function planTask(
  raw: string,
  people: Person[],
  signal: AbortSignal,
  followUp?: FollowUp,
): Promise<{ outline: TaskOutline; fallback: boolean }> {
  if (signal.aborted) throw Error('已取消')
  const agent = window.lumaTaskAgent
  if (!agent) return { outline: organize(raw, people), fallback: false }
  const guard = new AbortController()
  let timer: ReturnType<typeof setTimeout> | undefined
  const cancel = () => guard.abort()
  signal.addEventListener('abort', cancel, { once: true })
  try {
    const end = new Promise<never>((_, reject) => {
      guard.signal.addEventListener('abort', () => reject(new Error('整理已停止')), { once: true })
      timer = setTimeout(cancel, 8500)
    })
    const answer = await Promise.race([
      agent.organize({
        text: raw,
        ...(followUp ? { followUp: structuredClone(followUp) } : {}),
        people: people.map(({ id, name, role }) => ({ id, name, role })),
        locale: navigator.language,
        signal: guard.signal,
      }),
      end,
    ])
    return { outline: validOutline(answer, people), fallback: false }
  } catch {
    if (signal.aborted) throw Error('已取消')
    return { outline: organize(raw, people), fallback: true }
  } finally {
    clearTimeout(timer)
    signal.removeEventListener('abort', cancel)
  }
}
