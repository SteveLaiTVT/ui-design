export const categories = ['全部', '基础', '输入与选择', '导航', '信息展示', '反馈', '媒体'] as const
export type Category = (typeof categories)[number]
type Section = Exclude<Category, '全部'>
export type Control = {
  name: string
  label: string
  values: { id: string; label: string }[]
  initial: string
}
export type Settings = Record<string, string>
export type CatalogEntry = {
  id: string
  title: string
  group: Section
  desc: string
  controls: Control[]
  keywords: string
}
function choose(name: string, label: string, choices: string, initial?: string): Control {
  const values = choices.split(' ').map((choice) => {
    const [id, label] = choice.split('/')
    return { id, label: label ?? id }
  })
  return { name, label, values, initial: initial ?? values[0].id }
}
const size = choose('size', '尺寸', 'sm/小 md/中 lg/大', 'md')
const types = (choices: string, initial?: string) => choose('variant', '变体', choices, initial)
const shape = choose('shape', '形状', 'pill/胶囊 rounded/圆角')
const intent = choose(
  'intent',
  '语义色',
  'primary/主题 neutral/中性 success/成功 warning/提醒 danger/危险 info/信息',
)
const onOff = (key: string, label: string, checked = false) =>
  choose(key, label, 'false/关 true/开', String(checked))
const disabled = onOff('disabled', '禁用')
const fields = types('outline/描边 filled/填充 underline/下划线')
const emphasis = types('tonal/柔和 solid/实色 outline/描边')
const material = choose(
  'material',
  '材质',
  'solid/实底 soft/柔和 outline/描边 elevated/悬浮 frosted/磨砂 liquid/液态',
  'liquid',
)
const item = <I extends string>(
  id: I,
  title: string,
  group: Section,
  desc: string,
  controls: Control[],
  keywords = '',
) => ({ id, title, group, desc, controls, keywords })
export const components = [
  item(
    'Button',
    '按钮',
    '基础',
    '表达一个明确动作。主操作用实色，低优先级的操作可以使用柔和或描边样式。',
    [
      types('solid/实色 tonal/柔和 outline/描边 ghost/文字 elevated/悬浮 liquid/液态'),
      intent,
      size,
      shape,
      onOff('loading', '加载中'),
      disabled,
    ],
    'iconbutton 图标按钮 CTA 操作 胶囊',
  ),
  item(
    'MusicPlayer',
    '音乐播放器',
    '媒体',
    '呈现封面、歌曲与进度。可拖动进度条，切歌时会保留播放状态。',
    [types('liquid/液态 solid/实底 compact/迷你 immersive/沉浸'), onOff('favorite', '初始喜欢')],
    '音频 播放器 歌曲 液态玻璃 audio media',
  ),
  item(
    'ControlPanel',
    '控制面板',
    '输入与选择',
    '把相关的开关和连续调节放在一起。图标辅助辨认，文字负责说明用途。',
    [types('plain/简洁 soft/柔和 cards/卡片'), size, disabled],
    '快捷控制 开关 滑块 亮度 音量 switch slider controls',
  ),
  item(
    'ImageCard',
    '图片卡片',
    '信息展示',
    '在图片上叠放精简信息。背景明暗变化大时，用渐变遮罩或玻璃底衬保持可读性。',
    [
      types('overlay/叠放 glass/玻璃 stacked/图文'),
      choose('ratio', '图片比例', 'landscape/横向 square/方形'),
      onOff('action', '收藏按钮', true),
    ],
    '旅行 图文 景点 内容卡片 image',
  ),
  item(
    'Input',
    '输入框',
    '输入与选择',
    '短文本输入。标签明确字段含义，校验信息紧跟在字段下方。',
    [
      fields,
      size,
      choose('shape', '形状', 'rounded/圆角 pill/胶囊'),
      choose('state', '状态', 'normal/默认 success/成功 error/错误'),
      disabled,
    ],
    '表单 密码 邮箱 文本框 textfield password',
  ),
  item(
    'TabBar',
    '底部导航',
    '导航',
    '在三到五个平级目的地间快速切换。保留清晰的当前选中状态。',
    [types('liquid/液态 floating/悬浮 flat/平面'), onOff('showLabels', '文字标签', true)],
    '搜索 导航栏 液态玻璃 navigation dock tabbar',
  ),
  item(
    'Chip',
    '选择标签',
    '输入与选择',
    '用于筛选或表达偏好。支持多选和独立移除，保留标签的可读名称。',
    [emphasis, size, onOff('removable', '可移除'), disabled],
    'chips 筛选 胶囊 选项',
  ),
  item(
    'Avatar',
    '头像',
    '基础',
    '以人像、昵称首字或占位图表示用户。可组合在线状态和重叠头像组。',
    [
      choose('shape', '形状', 'circle/圆形 rounded/圆角'),
      choose('size', '尺寸', 'xs/极小 sm/小 md/中 lg/大 xl/极大', 'xl'),
      choose('status', '状态', 'online/在线 away/离开 busy/忙碌 offline/离线 none/无'),
      onOff('group', '头像组'),
    ],
    '用户 头像组 avatargroup',
  ),
  item(
    'Progress',
    '进度指示',
    '反馈',
    '展示有明确进度的操作。圆环适合紧凑空间，线性进度适合列表。',
    [types('ring/圆环 line/线性 meter/仪表'), intent, size, onOff('showValue', '显示数值', true)],
    '进度条 圆环 上传 进度环',
  ),
  item(
    'Segmented',
    '分段控制',
    '导航',
    '切换同一视图下的互斥选项，适合两到四个长度相近的短标签。',
    [types('soft/柔和 solid/实色 liquid/液态'), shape, size, disabled],
    '分段选择 切换器 选择 segment',
  ),
  item(
    'ProductCard',
    '商品卡片',
    '信息展示',
    '提供价格、摘要、收藏和加购操作。横排适合列表，竖排适合双列内容流。',
    [
      types('horizontal/横排 vertical/竖排 compact/紧凑'),
      choose('material', '材质', 'solid/实底 soft/柔和 outline/描边 elevated/悬浮', 'outline'),
      onOff('showFavorite', '收藏按钮', true),
    ],
    '购物车 电商 价格 商品',
  ),
  item(
    'Rating',
    '评分',
    '输入与选择',
    '以图形表达主观评价。可切换为只读展示，也可用方向键选择分值。',
    [types('star/星星 heart/爱心 like/点赞'), size, onOff('readOnly', '只读'), disabled],
    '打分 星级 点赞',
  ),
  item(
    'Switch',
    '开关',
    '输入与选择',
    '立即生效的二元选择。需要延迟提交的设置建议使用复选框。',
    [types('solid/标准 symbol/符号 slim/细轨'), intent, size, disabled],
    'toggle 切换',
  ),
  item(
    'Slider',
    '滑块',
    '输入与选择',
    '在一个范围内拖动调整数值，也可以用键盘精确增减。',
    [types('standard/标准 filled/填充 thin/细线'), size, intent, onOff('marks', '分刻度'), disabled],
    '滑动条 音量 亮度 range',
  ),
  item(
    'Checkbox',
    '复选框',
    '输入与选择',
    '同时选择多个选项，父级可用中间状态表示部分选中。',
    [choose('shape', '形状', 'rounded/圆角 circle/圆形'), size, onOff('indeterminate', '半选'), disabled],
    '多选框 勾选',
  ),
  item(
    'Carousel',
    '轮播图',
    '媒体',
    '以触摸滑动、左右方向键或指示器主动切换图片，避免自动切换打断阅读。',
    [
      choose('controls', '控制方式', 'both/全部 dots/圆点 arrows/箭头'),
      choose('ratio', '图片比例', 'landscape/横向 square/方形'),
    ],
    '相册 横滑 图片 banner gallery',
  ),
  item(
    'Tag',
    '标签',
    '基础',
    '标注分类、属性和状态。除颜色外，同时用文案说明含义。',
    [emphasis, intent, size, shape],
    'tag 徽标 状态 标记',
  ),
  item(
    'RadioGroup',
    '单选组',
    '输入与选择',
    '从互斥选项中做一次选择。每组使用相同的字段名，方向键在选项间切换。',
    [types('plain/简洁 card/卡片'), choose('layout', '排列', 'column/纵向 row/横向'), size, disabled],
    'radio 单选框',
  ),
  item(
    'Stepper',
    '步进器',
    '输入与选择',
    '按固定步长调整数量。到达边界时自动禁用对应方向。',
    [types('soft/柔和 outline/描边 separate/独立'), size, choose('step', '步长', '1 2 5'), disabled],
    '数量 数字 加减 计数器',
  ),
  item(
    'SearchBar',
    '搜索栏',
    '输入与选择',
    '提供提交、清空和即时筛选能力，兼容中文输入法组合输入。',
    [types('filled/填充 outline/描边 underline/下划线'), size, shape, disabled],
    '搜索框 查询',
  ),
  item(
    'Badge',
    '徽标',
    '基础',
    '以数字或圆点提示更新。超过上限时使用加号收敛宽度。',
    [
      choose('intent', '语义色', 'danger/危险 primary/主题 success/成功 warning/提醒 info/信息'),
      onOff('dot', '小圆点'),
      choose('count', '消息数', '3 28 109'),
    ],
    '角标 消息 计数',
  ),
  item(
    'PinInput',
    '验证码',
    '输入与选择',
    '用单一输入框接收一次性验证码，支持粘贴、自动填充和安全遮挡。',
    [fields, choose('length', '位数', '4 6', '6'), size, onOff('masked', '隐藏数字'), disabled],
    'OTP 短信 PIN 密码',
  ),
  item(
    'Select',
    '下拉选择',
    '输入与选择',
    '从预设列表选择当前值。适合城市、语言和配送方式等清晰分类。',
    [fields, size, disabled],
    'dropdown 选择器 下拉框',
  ),
  item(
    'Tabs',
    '选项卡',
    '导航',
    '分组展示同一层级的相关内容。方向键切换，Tab 键进入当前面板。',
    [types('underline/下划线 pills/胶囊 segmented/分段'), size, onOff('stretch', '等宽', true)],
    '页签 选项 标签栏',
  ),
  item(
    'ListItem',
    '列表项',
    '信息展示',
    '组合图标、标题、描述与后续入口。为整行提供统一点击区域。',
    [size, onOff('arrow', '箭头', true), onOff('divider', '分隔线', true), disabled],
    '设置行 listcell 菜单项',
  ),
  item(
    'Textarea',
    '多行输入',
    '输入与选择',
    '承载评论、反馈等较长内容。字数提示和校验结果可独立显示。',
    [fields, size, onOff('showCount', '字数统计', true), disabled],
    '文本域 字数 评论',
  ),
  item(
    'TopBar',
    '顶部导航',
    '导航',
    '组合返回、标题与辅助操作，留出安全区和滚动内容的起始空间。',
    [
      choose('material', '材质', 'solid/实底 soft/柔和 frosted/磨砂 liquid/液态', 'frosted'),
      choose('align', '标题位置', 'center/居中 start/靠左'),
    ],
    '顶栏 标题栏 appbar',
  ),
  item(
    'Alert',
    '行内提示',
    '反馈',
    '说明当前区域的结果或风险。提示内容可以常驻，也可以由用户关闭。',
    [
      emphasis,
      choose('intent', '状态', 'info/信息 success/成功 warning/提醒 danger/错误'),
      onOff('closable', '可关闭', true),
    ],
    '提示条 通知 警告 banner 消息',
  ),
  item(
    'Toast',
    '轻提示',
    '反馈',
    '短暂反馈操作结果。重要或不可逆的操作应另行确认，可撤销操作可提供快捷入口。',
    [
      choose('intent', '状态', 'success/成功 info/信息 warning/提醒 danger/错误'),
      choose('duration', '停留时间', '2000/2秒 4000/4秒 6000/6秒'),
      onOff('undo', '可撤销'),
    ],
    '消息通知 snackbar',
  ),
  item(
    'Dialog',
    '对话框',
    '反馈',
    '在当前上下文中确认关键选择。展示时锁定焦点，关闭后还给触发按钮。',
    [
      choose('material', '材质', 'solid/实底 frosted/磨砂 liquid/液态'),
      size,
      onOff('showClose', '关闭按钮', true),
    ],
    'modal 弹窗 确认框 overlay',
  ),
  item(
    'Sheet',
    '抽屉面板',
    '反馈',
    '承载分享、筛选等短流程。底部面板可下拉标题栏关闭，宽屏也可从右侧展开。',
    [
      choose('side', '方向', 'bottom/底部 right/右侧'),
      choose('material', '材质', 'solid/实底 frosted/磨砂 liquid/液态'),
      size,
    ],
    '抽屉 底部弹层 action sheet drawer 分享',
  ),
  item(
    'Menu',
    '操作菜单',
    '导航',
    '收纳低频操作。危险动作使用独立语义色并与普通操作分隔。',
    [
      choose('align', '对齐', 'start/靠左 center/居中 end/靠右', 'center'),
      onOff('danger', '危险操作', true),
    ],
    'dropdown menu 更多 弹出',
  ),
  item(
    'Popover',
    '气泡面板',
    '反馈',
    '在触发位置附近呈现补充信息或简短的交互内容。',
    [
      choose('side', '方向', 'top/上 bottom/下 left/左 right/右', 'bottom'),
      choose('material', '材质', 'elevated/悬浮 frosted/磨砂 liquid/液态'),
    ],
    '气泡 弹出框 popper',
  ),
  item(
    'Accordion',
    '折叠面板',
    '信息展示',
    '把长内容分为可展开区块，支持同时展开多个问题。',
    [types('line/分隔线 cards/卡片 soft/柔和'), onOff('multiple', '同时展开')],
    '折叠 FAQ 展开 collapse',
  ),
  item(
    'Pagination',
    '分页',
    '导航',
    '按页访问长列表，自动收起远端页码。移动端可以只保留上下页。',
    [types('tonal/柔和 solid/实色 compact/紧凑'), size, choose('pages', '页数', '5 10 30')],
    '页码 翻页',
  ),
  item(
    'EmptyState',
    '空状态',
    '反馈',
    '解释当前为什么没有内容，并提供一个可执行的下一步。',
    [choose('view', '场景', 'favorite/收藏 search/搜索 bag/购物袋'), size],
    '无内容 空白页 缺省页',
  ),
  item(
    'Surface',
    '材质面板',
    '基础',
    '统一容器的底色、边缘高光与层级。液态材质的高光会随指针轻微移动。',
    [material, choose('radius', '圆角', 'xs/极小 sm/小 md/中 lg/大 xl/极大 pill/胶囊', 'lg')],
    '材质 玻璃 磨砂 遮罩 surface glass',
  ),
  item(
    'Skeleton',
    '骨架屏',
    '反馈',
    '用与实际内容接近的形状提示加载，减少内容就绪时的布局跳动。',
    [types('text/文本 block/矩形 circle/圆形'), onOff('animated', '流光', true)],
    '占位 加载 loading',
  ),
  item(
    'Tooltip',
    '文字提示',
    '反馈',
    '为简短的图标按钮提供辅助解释。鼠标悬停或键盘聚焦即可查看。',
    [
      choose('side', '方向', 'top/上 bottom/下 left/左 right/右'),
      choose('delay', '延迟', '100/短 280/中 600/长', '280'),
    ],
    '气泡 提示 浮层',
  ),
  item(
    'Calendar',
    '日历',
    '输入与选择',
    '以本地日期选择单日。支持方向键、月切换和日期边界。',
    [types('circle/圆形 rounded/圆角 soft/柔和'), choose('firstDay', '首日', '1/周一 0/周日')],
    '日期 月份 date',
  ),
  item(
    'DatePicker',
    '日期选择',
    '输入与选择',
    '在日期字段附近展开日历，选择完自动返回。值使用本地年月日格式。',
    [types('outline/描边 filled/填充 soft/柔和'), disabled],
    '日期选择器 日历 时间',
  ),
  item(
    'ProfileCard',
    '个人名片',
    '信息展示',
    '组合头像、昵称、认证与关注动作。可作为个人主页入口或推荐关注卡。',
    [
      types('horizontal/横排 vertical/竖排 compact/紧凑'),
      choose('material', '材质', 'solid/实底 soft/柔和 elevated/悬浮 outline/描边', 'soft'),
      onOff('verified', '认证', true),
    ],
    '个人资料 关注 头像 用户',
  ),
] as const
export type ComponentId = (typeof components)[number]['id']
export function defaults(component: CatalogEntry): Settings {
  return Object.fromEntries(component.controls.map((c) => [c.name, c.initial]))
}
export const findComponent = (id: string) => components.find((component) => component.id === id)
export const matches = (keyword: string) => {
  const words = keyword.toLowerCase().trim().split(/\s+/)
  return components
    .filter((item) => {
      const text = [item.title, item.id, item.group, item.keywords, item.desc].join(' ').toLowerCase()
      return words.every((word) => text.includes(word))
    })
    .sort((a, b) => {
      const rank = (item: CatalogEntry) =>
        [item.title, item.id.toLowerCase()].some((name) => name === words[0])
          ? 0
          : [item.title, item.id.toLowerCase()].some((name) => name.startsWith(words[0]))
            ? 1
            : 2
      return rank(a) - rank(b)
    })
}
