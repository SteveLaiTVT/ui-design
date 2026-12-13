import type { ComponentId } from './catalog'
export type ApiRow = readonly [string, string, string]
const open: ApiRow = ['open / defaultOpen', 'boolean', '控制面板显隐，也可只提供默认值']
const trigger: ApiRow = ['trigger', 'ReactElement', '单个可以接收 ref 和事件的触发元素']
const opened: ApiRow = ['onOpenChange', '(open: boolean) => void', '展开或关闭时触发']
const checked: ApiRow = ['checked / defaultChecked', 'boolean', '受控状态和非受控初始状态，二选一']
const checkChange: ApiRow = ['onCheckedChange', '(checked: boolean) => void', '勾选或开关发生变化时触发']
const options: ApiRow = ['options', 'Option[]', '每项提供唯一的 value 和 label，可传 icon 及 disabled']
const value = (type: string): ApiRow => [
  'value / defaultValue',
  type,
  '当前值或初始值，受控时需要同步更新 value',
]
const change = (type: string): ApiRow => [
  'onValueChange',
  '(value: ' + type + ') => void',
  '选择或输入变化后触发，参数为新值',
]
const stringValue = [value('string'), change('string')]
const numberValue = [value('number'), change('number')]
const bounds: ApiRow = ['min / max / step', 'number', '数值下限、上限与每次增减的步长']
const field: ApiRow = ['label / hint / error', 'ReactNode', '字段名称、说明与错误，错误信息优先展示']
const title: ApiRow = ['title / description', 'ReactNode', '标题与辅助说明']
const material: ApiRow = ['material', 'Material', '设置实底、柔和、描边、悬浮、磨砂或液态材质']
const selectDate: ApiRow = [
  'onSelectDate',
  '(day: string) => void',
  '确认日期时触发，重复选择当前日期也会触发',
]
const month: ApiRow = ['defaultMonth', 'YYYY-MM', '未选日期时首次显示的月份']
const date: ApiRow = ['min / max', 'YYYY-MM-DD', '按本地日期约束选择范围，包含首尾两天']
export const api: Record<ComponentId, readonly ApiRow[]> = {
  Button: [
    ['children', 'ReactNode', '按钮文案，纯图标使用带 aria-label 的 IconButton'],
    ['leading / trailing', 'ReactNode', '内容前后的图标'],
    ['onClick', 'MouseEventHandler', '点击回调，加载或禁用时不触发'],
    ['block', 'boolean', '占满可用宽度'],
  ],
  MusicPlayer: [
    ['tracks', 'AudioTrack[]', '歌曲包含 src、title、artist，可提供 cover 和秒数 duration'],
    ...numberValue,
    ['initialTime', 'number', '第一首歌曲的初始播放秒数'],
    ['favorites', 'readonly string[]', '喜欢的曲目地址列表'],
    ['onFavoritesChange', '(ids) => void', '收藏列表变化时触发'],
    ['onPlayingChange', '(playing) => void', '通知外部同步播放状态'],
  ],
  ControlPanel: [
    ['items', 'ControlItem[]', '按顺序声明 switch 与 slider 控件，提供 label 和 icon'],
    ['items[].props', 'SwitchProps | SliderProps', '为每个子控件单独传入属性与事件'],
  ],
  ImageCard: [
    ['src / alt', 'string', '封面地址与内容替代文本'],
    title,
    ['ratio', 'CSS aspect-ratio', '例如 4 / 3'],
    ['action / eyebrow', 'ReactNode', '右侧动作与标题上方标记'],
  ],
  Input: [
    ...stringValue,
    field,
    ['leading / trailing', 'ReactNode', '输入区两端的内容'],
    ['clearable', 'boolean', '显示清空操作，清空后焦点留在输入框'],
    ['success', 'boolean', '通过校验时显示成功图标'],
  ],
  TabBar: [options, ...stringValue, ['showLabels', 'boolean', '隐藏视觉标签时仍保留屏幕阅读器文案']],
  Chip: [
    checked,
    checkChange,
    ['icon', 'ReactNode', '文本前方图标'],
    ['onRemove', '() => void', '提供后显示移除按钮，外部负责更新列表'],
  ],
  Avatar: [
    ['src / alt', 'string', '人像地址与名称'],
    ['fallback', 'ReactNode', '图片不可用时的占位内容'],
    ['size', 'Size | xs | xl | number', '指定尺寸档位或自定义像素值'],
    ['status', 'online | offline | busy | away', '传入后会显示状态点'],
  ],
  Progress: [
    ['value / max', 'number', '以 value ÷ max 计算进度，max 默认 100'],
    ['label', 'string', '进度的无障碍名称，线形样式会显示该名称'],
    ['children', 'ReactNode', '自定义圆环内部或线形上方内容'],
  ],
  Segmented: [options, ...stringValue, ['name', 'string', '表单字段名，缺省自动生成唯一名称']],
  ProductCard: [
    title,
    ['src', 'string', '商品图地址'],
    ['price', 'ReactNode', '带货币符号的价格'],
    ['onAdd', '() => void', '加购按钮事件'],
    ['action', 'ReactNode', '自定义价格右侧操作'],
    checked,
    checkChange,
  ],
  Rating: [
    ...numberValue,
    ['max', 'number', '整数评分上限，1 至 100，默认 5'],
    ['readOnly', 'boolean', '仅展示，不参与表单选择'],
  ],
  Switch: [checked, checkChange, ['label', 'ReactNode', '可点击的标签，无文本时提供 aria-label']],
  Slider: [
    ...numberValue,
    bounds,
    ['marks', 'boolean', '轨道刻度，最多显示 30 档'],
    ['formatValue', '(value) => string', '数值和读屏反馈的格式化方法'],
  ],
  Checkbox: [checked, checkChange, ['indeterminate', 'boolean', '部分选中的视觉和语义状态，由外部控制']],
  Carousel: [
    ['slides', 'Slide[]', '每张图片有 src、alt 和可选覆盖内容 content'],
    ...numberValue,
    ['ratio', 'CSS aspect-ratio', '滑动区域宽高比'],
    ['fit', 'cover | contain', '图片裁剪方式'],
  ],
  Tag: [
    ['children', 'ReactNode', '可放文字与图标，不含点击状态'],
    ['intent', 'Intent', 'primary、neutral、info、success、warning 或 danger'],
  ],
  RadioGroup: [options, ...stringValue, ['name', 'string', '提交到表单时的字段名称']],
  Stepper: [...numberValue, bounds, ['labels', '[string, string]', '减少和增加按钮的无障碍名称']],
  SearchBar: [
    ...stringValue,
    ['onSearch', '(term: string) => void', '按回车后提交去除首尾空白的内容'],
    ['clearable', 'boolean', '是否提供清空按钮'],
  ],
  Badge: [
    ['count / max', 'number', '数字与显示上限，默认上限 99'],
    ['dot / showZero', 'boolean', '圆点模式或显示零值'],
    ['children', 'ReactNode', '标记依附的元素'],
  ],
  PinInput: [
    ...stringValue,
    ['length', 'number', '数字格数，支持 1 到 12 位'],
    ['onComplete', '(code: string) => void', '填满后触发，不存储验证码'],
    ['masked', 'boolean', '用圆点隐藏已输入的数字'],
  ],
  Select: [options, ...stringValue, ['label / placeholder', 'string', '字段标题和未选择时的提示']],
  Tabs: [
    ['options', 'TabOption[]', '在普通选项基础上增加 content 面板内容'],
    ...stringValue,
    ['stretch', 'boolean', '等分可用宽度'],
  ],
  ListItem: [
    title,
    ['leading / trailing', 'ReactNode', '图标、辅助文本或角标'],
    ['onClick', 'MouseEventHandler', '整行的点击回调'],
  ],
  Textarea: [
    ...stringValue,
    field,
    ['maxLength', 'number', '允许的最大文本长度，遵循原生 textarea 规则'],
  ],
  TopBar: [
    ['title', 'ReactNode', '当前页面标题'],
    ['leading / trailing', 'ReactNode', '左右两侧的操作入口'],
    material,
  ],
  Alert: [
    title,
    ['action', 'ReactNode', '内容下方的操作入口'],
    ['onClose', '() => void', '传入后显示关闭按钮，外部控制提示是否保留'],
  ],
  Toast: [
    ['Toast', '组件', '在指定容器内呈现，传入 message、intent 和 onDismiss'],
    ['ToastProvider', '组件', '在调用 useToast 的组件外提供上下文'],
    ['toast', 'string | ToastOptions', '传入文本或包含 message、intent、duration、action 的对象'],
    ['dismiss', '(id?: number) => void', '关闭指定轻提示，不传 id 时清空队列'],
  ],
  Dialog: [
    trigger,
    title,
    open,
    opened,
    material,
    ['footer', 'ReactNode', '底部操作区，可使用 DialogClose 关闭'],
    ['preventOutsideClose', 'boolean', '阻止点击遮罩关闭'],
  ],
  Sheet: [
    trigger,
    title,
    open,
    opened,
    material,
    ['side', 'bottom | right', '底部或右侧面板'],
    ['swipeToClose', 'boolean', '下拉标题栏关闭底部面板，默认为 true'],
  ],
  Menu: [
    trigger,
    ['items', 'MenuItem[]', '提供 key、label 和可选的 icon、onSelect、danger 或 divider'],
    ['onAction', '(key: string) => void', '选中菜单项时通知外部'],
    open,
    opened,
  ],
  Popover: [
    trigger,
    open,
    opened,
    ['children', 'ReactNode', '支持放入可交互内容'],
    ['align', 'start | center | end', '相对于触发器对齐'],
  ],
  Accordion: [
    ['items', 'AccordionItem[]', '每项包含 value、title 和 content'],
    value('string[]'),
    change('string[]'),
  ],
  Pagination: [['pages', 'number', '总页数，页码从 1 起'], ...numberValue],
  EmptyState: [title, ['icon / action', 'ReactNode', '插图、图标与下一步操作入口']],
  Surface: [
    material,
    ['tone', 'auto | light | dark', '玻璃表面的内容明暗倾向'],
    ['interactiveLight', 'boolean', '液态高光是否随指针移动'],
  ],
  Skeleton: [
    ['width / height', 'CSS length', '指定占位尺寸，例如 72 或 80%'],
    ['animated', 'boolean', '是否开启流光，遵循减少动态效果偏好'],
  ],
  Tooltip: [
    trigger,
    ['children', 'ReactNode', '简短提示文案'],
    ['delay', 'number', '等待毫秒数，默认 280'],
  ],
  Calendar: [
    ...stringValue,
    date,
    month,
    selectDate,
    ['disabledDate', '(day) => boolean', '禁用某些日期，day 为 YYYY-MM-DD 字符串'],
  ],
  DatePicker: [
    ...stringValue,
    date,
    month,
    selectDate,
    ['placeholder', 'string', '未选日期时显示的字段提示'],
  ],
  ProfileCard: [
    ['avatar', 'AvatarProps', '头像的图片、替代文字与状态'],
    ['name / bio', 'string / ReactNode', '名称和个人简介'],
    checked,
    checkChange,
  ],
}
