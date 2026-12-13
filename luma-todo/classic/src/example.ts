import { apply, blank, getTask } from './state'
import type { Input, Category, Face } from './state'

export function sampleBoard() {
  let b = blank()
  const change = (op: string, values: Input) => {
    b = apply(b, { op, values }, new Date(Date.UTC(2026, 11, 6, 2, 0, b.version * 70)).toISOString())
  }
  const people: [string, string, string, Face][] = [
    ['lan', '小岚', '出行规划与路线比较', 'bird'],
    ['ju', '橘子', '照片筛选与相册设计', 'cat'],
    ['he', '一禾', '餐食、采购与居家事务', 'sprout'],
    ['mo', '墨墨', '资料查证与阅读整理', 'octopus'],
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
  add('plants', '阳台香草种植清单', '给只有半天日照的阳台找两种容易照料的香草。', 'food', [
    ['确认采光条件', 'he', '朝东，每天约有四小时日照。'],
    ['筛选品种', 'mo', '薄荷和细香葱都耐半阴，也能用来做饭。'],
    ['列出所需材料', 'he', '薄荷和细香葱各一盆，分开栽种。备两个带排水孔的花盆和一袋疏松营养土。'],
  ])
  add('walks', '近郊散步路线', '找一条不用开车、适合带家人走的半日路线。', 'travel', [
    ['筛选平缓步道', 'lan', '留下河畔绿道和山脚步道。'],
    ['比较交通方式', 'lan', '河畔绿道离车站更近，走到起点约 5 分钟。'],
    ['查找中途休息点', 'mo', '途经两处有遮荫的长椅和一家咖啡馆。'],
    ['整理推荐路线', 'lan', '推荐河畔绿道，从车站走到河滨公园，沿河慢走 2.6 公里，再从旧桥折返。'],
  ])
  add('delivery', '搬家纸箱用量估算', '只计算书房里的书、文具和小件摆设。', 'parcel', [
    ['按类别清点物品', 'he', '书分成四摞，另有一抽屉文具和几件易碎摆设。'],
    ['估算用量', 'he', '准备 4 个小箱装书、2 个中箱放文具和摆设，再备一卷缓冲纸。'],
  ])
  const coffee = add(
    'coffee',
    '咖啡机维修询价',
    '先比较维修费用与保修条件，拿到报价再决定是否送修。',
    'coffee',
    [
      ['整理故障描述', 'he', '记录了经常出水变慢、偶尔漏水的情况。'],
      ['核对保修范围', 'mo', '保修已到期，需另行确认检测费和零件费。'],
      ['收集维修报价', 'he'],
      ['比较费用和保修条款', 'he'],
    ],
  )
  coffee(3, 'start')
  coffee(3, 'wait', '等维修店回复报价，收到后继续比价')
  const articles = add(
    'reading',
    '本周阅读简报',
    '把收藏的长文整理成一份能在通勤时读完的简报。',
    'document',
    [
      ['去掉重复内容', 'mo', '12 篇收藏中有两篇为转载，保留 10 篇原文。'],
      ['提炼每篇要点', 'mo'],
      ['按主题整理', 'mo'],
      ['整理成一页简报', 'mo'],
    ],
  )
  articles(2, 'start', '正在从 10 篇文章里提炼要点')
  const food = add(
    'dinner',
    '下周晚餐计划',
    '为两个成年人准备五顿工作日晚餐，兼顾蔬菜和蛋白质。',
    'food',
    [
      ['整理现有食材', 'he', '先用掉冰箱里的番茄、西兰花和鸡蛋。'],
      ['核对饮食偏好', 'he', '口味清淡，不安排油炸菜。'],
      ['搭配五天的菜单', 'he'],
      ['核对营养搭配', 'mo'],
      ['合并采购清单', 'he'],
    ],
  )
  food(3, 'start', '正在搭配 5 份半小时内能做好的晚餐')
  const photo = add(
    'album',
    '旅行照片精选',
    '从上次旅行的照片中挑出 30 张，整理成适合家人一起看的相册。',
    'photo',
    [
      ['整理照片来源', 'ju', '共找到 368 张照片，按拍摄顺序排好。'],
      ['去掉重复和模糊照片', 'ju', '剔除 82 张相似或失焦的照片。'],
      ['按地点分组', 'lan', '分成湖边、老城、山间小路、列车和市集 5 组。'],
      ['精选照片', 'ju'],
      ['给相册分章', 'lan', undefined, true],
      ['编排成册', 'ju'],
    ],
  )
  photo(4, 'start', '正在从 286 张照片里挑选 30 张')
  photo(5, 'start', '正在整理各地点的简短说明')
  const trip = add(
    'kyoto',
    '京都周末旅行',
    '安排两晚轻松的京都小旅行，优先留出散步和吃饭的时间。',
    'travel',
    [
      ['确定想去的地方', 'lan', '保留鸭川、清水寺和锦市场，给每天下午留出空档。'],
      ['比较住宿区域', 'mo', '筛选出两个预算相近的区域，区别在于环境和换乘。'],
      ['选定住宿区域', 'lan'],
      ['整理交通和步行路线', 'lan'],
      ['汇总两日行程', 'lan'],
    ],
  )
  trip(3, 'start')
  change('ask_user', {
    agent: 'lan',
    task: 'kyoto',
    step: 's3',
    rev: 2,
    question: '京都的两晚，想住哪里？',
    context: '价格相近。小岚推荐鸭川边，方便散步。',
    options: [
      {
        label: '住鸭川边',
        detail: '出门就能沿河散步，去锦市场也方便。往返车站要多换乘一次。',
        recommended: true,
      },
      { label: '住京都站旁', detail: '拖着行李少走路，返程方便。去河边需要多坐几站车。' },
    ],
  })
  return b
}
