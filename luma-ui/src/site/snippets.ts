import type { ComponentId, Settings } from './catalog'
import type { LumaTheme } from '../lib'

const numeric = new Set(['count', 'max', 'pages', 'step', 'length', 'delay', 'firstDay', 'duration'])
function attribute(key: string, value: string) {
  if (value === 'true') return key
  if (value === 'false' || numeric.has(key)) return key + '={' + value + '}'
  return key + '="' + value + '"'
}
function indent(text: string, level = 1) {
  return text
    .split('\n')
    .map((line) => '  '.repeat(level) + line)
    .join('\n')
}
const status = {
  success: '已保存到收藏夹',
  info: '已复制链接',
  warning: '请先选择一张图片',
  danger: '保存失败，请重试',
}

export function snippet(id: ComponentId, settings: Settings, theme?: LumaTheme) {
  const s = { ...settings }
  const imports = new Set<string>()
  const icons = new Set<string>()
  const hookLines: string[] = []
  const lines: string[] = []
  const use = (...names: string[]) => names.forEach((n) => imports.add(n))
  const icon = (...names: string[]) => names.forEach((n) => icons.add(n))
  const state = (key: string, initial = 'false') => {
    const setter = 'set' + key.charAt(0).toUpperCase() + key.slice(1)
    hookLines.push('const [' + key + ', ' + setter + '] = useState(' + initial + ')')
  }
  const prop = (name: string) => attribute(name, s[name])
  const props = (...names: string[]) => names.map(prop).join(' ')
  const ratio = s.ratio === 'square' ? '1 / 1' : '3 / 2'
  const is = (key: string) => s[key] === 'true'
  let body = ''
  if (id !== 'Toast' && !(id === 'Avatar' && is('group'))) use(id)
  switch (id) {
    case 'Button':
      state('added')
      icon('Check', 'Plus')
      body =
        '<Button ' +
        props('variant', 'intent', 'size', 'shape') +
        '\n  ' +
        props('loading', 'disabled') +
        '\n  leading={added ? <Check /> : <Plus />}\n  onClick={() => setAdded(!added)}>\n  {added ? "已添加" : "添加"}\n</Button>'
      break
    case 'MusicPlayer':
      lines.push(
        'const tracks = [\n  { title: "Violet Hour", artist: "Mira Lane",\n    src: "/luma/violet.mp3", cover: "/luma/dusk.webp", duration: 144 },\n  { title: "Slow Tides", artist: "Luma Studio",\n    src: "/luma/shore.mp3", cover: "/luma/tides.webp", duration: 120 },\n  { title: "Golden Bloom", artist: "Theo Bay",\n    src: "/luma/bloom.mp3", cover: "/luma/cosmos.webp", duration: 160 }\n]',
      )
      body =
        '<MusicPlayer tracks={tracks} ' +
        prop('variant') +
        (is('favorite') ? '\n  defaultFavorites={[tracks[0].src]}' : '') +
        ' />'
      break
    case 'ControlPanel': {
      icon('Wifi', 'Moon', 'Sun', 'Volume2')
      const shared = 'size: "' + s.size + '", disabled: ' + s.disabled
      body =
        '<ControlPanel ' +
        prop('variant') +
        ' items={[\n' +
        '  { type: "switch", label: "无线网络", icon: <Wifi />,\n    props: { defaultChecked: true, ' +
        shared +
        ' } },\n' +
        '  { type: "switch", label: "勿扰模式", icon: <Moon />,\n    props: { ' +
        shared +
        ' } },\n' +
        '  { type: "slider", label: "亮度", divider: true, icon: <Sun />,\n    props: { defaultValue: 68, ' +
        shared +
        ' } },\n' +
        '  { type: "slider", label: "音量", icon: <Volume2 />,\n    props: { defaultValue: 38, ' +
        shared +
        ' } }\n]} />'
      break
    }
    case 'ImageCard':
      if (is('action')) {
        state('saved')
        use('IconButton')
        icon('Bookmark')
      }
      body =
        '<ImageCard src="/luma/alps.webp" alt="雪峰与绿色山谷"\n  title="阿尔卑斯山" description="瑞士 · 采尔马特"\n  ' +
        prop('variant') +
        ' ratio="' +
        ratio +
        '"' +
        (is('action')
          ? '\n  action={\n    <IconButton aria-label="收藏景点" aria-pressed={saved}\n      variant="' +
            (s.variant === 'stacked' ? 'tonal' : 'liquid') +
            '" onClick={() => setSaved(!saved)}>\n      <Bookmark fill={saved ? "currentColor" : "none"} />\n    </IconButton>\n  }'
          : '') +
        ' />'
      break
    case 'Input':
      icon('Mail')
      body =
        '<Input type="email" label="电子邮箱" leading={<Mail />}\n  placeholder="输入电子邮箱" defaultValue="hello@luma.design"\n  ' +
        props('size', 'variant', 'shape', 'disabled') +
        ' clearable' +
        (s.state === 'error'
          ? '\n  error="邮箱格式有误，请检查后重试"'
          : s.state === 'success'
            ? '\n  success'
            : '') +
        ' />'
      break
    case 'TabBar':
      icon('Home', 'Compass', 'Heart', 'UserRound')
      body =
        '<TabBar ' +
        props('variant', 'showLabels') +
        ' options={[\n  { value: "home", label: "首页", icon: <Home /> },\n  { value: "explore", label: "发现", icon: <Compass /> },\n  { value: "likes", label: "喜欢", icon: <Heart /> },\n  { value: "me", label: "我的", icon: <UserRound /> }\n]} />'
      break
    case 'Chip':
      icon('Plane', 'Music2', 'Camera', 'Coffee')
      lines.push(
        'const options = [\n  { text: "旅行", icon: <Plane /> }, { text: "音乐", icon: <Music2 /> },\n  { text: "摄影", icon: <Camera /> }, { text: "咖啡", icon: <Coffee /> }\n]',
      )
      if (is('removable')) state('items', 'options')
      body =
        '<div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>\n  {' +
        (is('removable') ? 'items' : 'options') +
        '.map((item, i) => (\n    <Chip key={item.text} icon={item.icon} defaultChecked={i % 2 === 0}\n      ' +
        props('size', 'variant', 'disabled') +
        (is('removable') ? '\n      onRemove={() => setItems(items.filter(x => x !== item))}' : '') +
        '>\n      {item.text}\n    </Chip>\n  ))}\n</div>'
      break
    case 'Avatar':
      if (is('group')) {
        use('AvatarGroup')
        body =
          '<AvatarGroup ' +
          props('size', 'shape') +
          ' max={3} items={[\n  { src: "/luma/face1.webp", alt: "林夏"' +
          (s.status !== 'none' ? ', status: "' + s.status + '"' : '') +
          ' },\n  { src: "/luma/face2.webp", alt: "Theo" },\n  { src: "/luma/face3.webp", alt: "陈屿" },\n  { src: "/luma/face4.webp", alt: "Emma" }\n]} />'
      } else
        body =
          '<Avatar src="/luma/face1.webp" alt="林夏"\n  ' +
          props('size', 'shape') +
          (s.status !== 'none' ? ' ' + prop('status') : '') +
          ' />'
      break
    case 'Progress':
      body =
        '<Progress label="上传进度" value={72}\n  ' +
        props('size', 'variant', 'intent', 'showValue') +
        ' />'
      break
    case 'Segmented':
      body =
        '<Segmented aria-label="时间范围" defaultValue="week"\n  ' +
        props('size', 'variant', 'shape', 'disabled') +
        '\n  options={[\n    { value: "day", label: "日" }, { value: "week", label: "周" },\n    { value: "month", label: "月" }, { value: "year", label: "年" }\n  ]} />'
      break
    case 'ProductCard':
      state('quantity', '0')
      body =
        '<>\n  <ProductCard src="/luma/headphones.webp" title="Halo 头戴耳机"\n    description="云雾白 · 主动降噪" price="¥ 899"\n    ' +
        props('variant', 'material', 'showFavorite') +
        '\n    onAdd={() => setQuantity(q => q + 1)} />\n  <output>购物袋 · {quantity}</output>\n</>'
      break
    case 'Rating':
      body = '<Rating defaultValue={4} ' + props('variant', 'size', 'readOnly', 'disabled') + ' />'
      break
    case 'Switch':
      body =
        '<Switch label="消息通知" defaultChecked\n  ' +
        props('variant', 'intent', 'size', 'disabled') +
        ' />'
      break
    case 'Slider':
      body =
        '<Slider label="音量" defaultValue={62} showValue\n  ' +
        props('variant', 'size', 'intent', 'marks', 'disabled') +
        (is('marks') ? ' step={10}' : '') +
        ' />'
      break
    case 'Checkbox':
      body =
        '<Checkbox label="保存到我的收藏" defaultChecked\n  ' +
        props('shape', 'size', 'indeterminate', 'disabled') +
        ' />'
      break
    case 'Carousel':
      body =
        '<Carousel ratio="' +
        ratio +
        '" ' +
        prop('controls') +
        ' slides={[\n  { src: "/luma/cove.webp", alt: "蔚蓝海湾" },\n  { src: "/luma/lake.webp", alt: "暮光湖畔" },\n  { src: "/luma/alps.webp", alt: "雪山牧场" },\n  { src: "/luma/cosmos.webp", alt: "橙色花海" }\n]} />'
      break
    case 'Tag':
      body = '<Tag ' + props('variant', 'intent', 'shape', 'size') + '>限时优惠</Tag>'
      break
    case 'RadioGroup':
      body =
        '<RadioGroup aria-label="配送方式" defaultValue="express"\n  ' +
        props('variant', 'layout', 'size', 'disabled') +
        '\n  options={[\n    { value: "express", label: "快递配送" },\n    { value: "pickup", label: "到店自取" },\n    { value: "local", label: "同城速送" }\n  ]} />'
      break
    case 'Stepper':
      body =
        '<Stepper aria-label="商品数量" defaultValue={3}\n  ' +
        props('size', 'variant', 'step', 'disabled') +
        ' />'
      break
    case 'SearchBar':
      state('query', '""')
      body =
        '<>\n  <SearchBar aria-label="搜索内容" placeholder="搜索你感兴趣的内容"\n    ' +
        props('variant', 'size', 'shape', 'disabled') +
        '\n    onSearch={setQuery} />\n  {query && <output>正在搜索「{query}」</output>}\n</>'
      break
    case 'Badge':
      icon('Bell')
      body = '<Badge ' + props('intent', 'count', 'dot') + '>\n  <Bell aria-label="消息" />\n</Badge>'
      break
    case 'PinInput':
      body =
        '<PinInput aria-label="验证码" ' +
        props('length', 'size', 'variant') +
        '\n  ' +
        props('masked', 'disabled') +
        ' />'
      break
    case 'Select':
      body =
        '<Select aria-label="城市" placeholder="选择城市" defaultValue="杭州"\n  ' +
        props('size', 'variant', 'disabled') +
        '\n  options={["上海", "杭州", "成都", "深圳", "北京", "广州"].map(\n    value => ({ value, label: value })\n  )} />'
      break
    case 'Tabs':
      body =
        '<Tabs ' +
        props('variant', 'size', 'stretch') +
        ' options={[\n  { value: "top", label: "推荐", content: "湖畔暮色" },\n  { value: "friends", label: "关注", content: "徒步雪山" },\n  { value: "local", label: "附近", content: "海风吹过的夏天" }\n]} />'
      break
    case 'ListItem':
      state('active', '""')
      body =
        '<div>\n  {["个人资料", "通知设置", "语言偏好"].map(title => (\n    <ListItem key={title} title={title} onClick={() => setActive(title)}\n      ' +
        props('size', 'arrow', 'divider', 'disabled') +
        ' />\n  ))}\n  <output>{active}</output>\n</div>'
      break
    case 'Textarea':
      body =
        '<Textarea label="分享想法" placeholder="留下你想说的话…" maxLength={100}\n  ' +
        props('variant', 'size', 'showCount', 'disabled') +
        ' />'
      break
    case 'TopBar':
      use('IconButton')
      icon('ChevronLeft', 'Image')
      state('photos')
      body =
        '<TopBar ' +
        props('material', 'align') +
        ' title={photos ? "照片" : "相册"}\n  leading={\n    <IconButton aria-label={photos ? "返回相册" : "打开照片"}\n      onClick={() => setPhotos(!photos)} size="sm" variant="ghost">\n      {photos ? <ChevronLeft /> : <Image />}\n    </IconButton>\n  } />'
      break
    case 'Alert':
      if (is('closable')) state('closed')
      body =
        '<Alert title="' +
        {
          info: '有新的版本可用',
          success: '更改已保存',
          warning: '存储空间不足',
          danger: '网络连接中断',
        }[s.intent] +
        '"\n  ' +
        props('variant', 'intent') +
        (is('closable') ? ' onClose={() => setClosed(true)}' : '') +
        ' />'
      if (is('closable')) body = 'closed ? null : (\n' + indent(body) + '\n)'
      break
    case 'Toast':
      use('ToastProvider', 'useToast', 'Button')
      lines.push(
        'function Trigger() {\n  const { toast } = useToast()\n  return (\n    <Button onClick={() => toast({\n      message: "' +
          status[s.intent as keyof typeof status] +
          '",\n      intent: "' +
          s.intent +
          '", duration: ' +
          s.duration +
          (is('undo') ? ',\n      action: { label: "撤销", onClick: () => toast("已撤销") }' : '') +
          '\n    })}>显示轻提示</Button>\n  )\n}',
      )
      body = '<ToastProvider><Trigger /></ToastProvider>'
      break
    case 'Dialog':
      use('DialogClose', 'Button')
      body =
        '<Dialog title="删除这张照片？" ' +
        props('material', 'size', 'showClose') +
        '\n  description="照片将从当前相册中移除，30 天内可从最近删除中恢复。"\n  trigger={<Button variant="tonal">打开对话框</Button>}\n  footer={<>\n    <DialogClose asChild><Button variant="tonal" intent="neutral">取消</Button></DialogClose>\n    <DialogClose asChild><Button intent="danger">删除</Button></DialogClose>\n  </>} />'
      break
    case 'Sheet':
      use('Button', 'DialogClose', 'ListItem')
      body =
        '<Sheet title="分享组件" ' +
        props('side', 'size', 'material') +
        '\n  trigger={<Button variant="tonal">分享给朋友</Button>}>\n  <DialogClose asChild>\n    <ListItem title="复制链接" onClick={() => navigator.clipboard.writeText(location.href)} />\n  </DialogClose>\n</Sheet>'
      break
    case 'Menu':
      use('Button')
      state('saved')
      body =
        '<Menu ' +
        prop('align') +
        ' trigger={<Button variant="tonal">更多操作</Button>}\n  items={[\n    { key: "copy", label: "复制链接", onSelect: () => navigator.clipboard.writeText(location.href) },\n    { key: "save", label: saved ? "取消收藏" : "加入收藏", onSelect: () => setSaved(!saved) }' +
        (is('danger')
          ? ',\n    { key: "remove", label: "移除", danger: true, divider: true, onSelect: () => setSaved(false) }'
          : '') +
        '\n  ]} />'
      break
    case 'Popover':
      use('Button', 'Switch')
      body =
        '<Popover aria-label="偏好设置" ' +
        props('side', 'material') +
        '\n  trigger={<Button variant="outline">偏好设置</Button>}>\n  <Switch label="显示歌词" />\n</Popover>'
      break
    case 'Accordion':
      body =
        '<Accordion ' +
        props('variant', 'multiple') +
        ' items={[\n  { value: "theme", title: "怎样更换主题色？", content: "选择一个色点或从图片中取色。" },\n  { value: "mode", title: "支持深色模式吗？", content: "支持，也可跟随系统。" }\n]} />'
      break
    case 'Pagination':
      body = '<Pagination ' + props('variant', 'size', 'pages') + ' defaultValue={2} />'
      break
    case 'EmptyState': {
      const [name, action, mark] =
        s.view === 'bag'
          ? ['购物袋是空的', '看看商品', 'ShoppingBag']
          : s.view === 'search'
            ? ['找不到相关内容', '重新搜索', 'Search']
            : ['还没有收藏', '浏览组件', 'Bookmark']
      use('Button')
      icon(mark)
      body =
        '<EmptyState ' +
        prop('size') +
        ' icon={<' +
        mark +
        ' />} title="' +
        name +
        '"\n  action={<Button variant="tonal" size="sm" onClick={() => history.back()}>' +
        action +
        '</Button>} />'
      break
    }
    case 'Surface':
      body =
        '<Surface ' +
        props('material', 'radius') +
        ' style={{ padding: 28 }}>\n  为内容提供清晰的层次\n</Surface>'
      break
    case 'Skeleton':
      body =
        '<Skeleton ' +
        props('variant', 'animated') +
        ' width={' +
        (s.variant === 'circle' ? '74' : '"88%"') +
        '} />'
      break
    case 'Tooltip':
      use('IconButton')
      state('liked')
      icon('Heart')
      body =
        '<Tooltip ' +
        props('side', 'delay') +
        ' trigger={\n  <IconButton aria-label="喜欢" aria-pressed={liked} onClick={() => setLiked(!liked)}>\n    <Heart fill={liked ? "currentColor" : "none"} />\n  </IconButton>\n}>喜欢</Tooltip>'
      break
    case 'Calendar':
      body = '<Calendar ' + props('variant', 'firstDay') + ' />'
      break
    case 'DatePicker':
      body = '<DatePicker placeholder="选择出发日期" ' + props('variant', 'disabled') + ' />'
      break
    case 'ProfileCard':
      body =
        '<ProfileCard name="林夏" bio="旅行摄影师" avatar={{ src: "/luma/face1.webp" }}\n  ' +
        props('variant', 'material', 'verified') +
        ' />'
      break
  }
  if (theme) {
    use('LumaProvider')
    const pairs = Object.entries({
      seed: theme.seed,
      mode: theme.mode,
      radius: theme.radius,
      contrast: theme.contrast,
      motion: theme.motion,
      transparency: theme.transparency,
    })
    const attrs = pairs.map(([k, v]) => attribute(k, v))
    body =
      '<LumaProvider ' +
      attrs.slice(0, 3).join(' ') +
      '\n  ' +
      attrs.slice(3).join(' ') +
      '>\n' +
      indent(id === 'Alert' && is('closable') ? '{' + body + '}' : body) +
      '\n</LumaProvider>'
  }
  const result = [
    hookLines.length ? 'import { useState } from "react"' : '',
    icons.size ? 'import { ' + Array.from(icons).join(', ') + ' } from "lucide-react"' : '',
    'import { ' + Array.from(imports).join(', ') + ' } from "@luma-design/ui"',
    'import "@luma-design/ui/styles.css"',
  ]
    .filter(Boolean)
    .join('\n')
  const code =
    'export default function Example() {\n' +
    (hookLines.length ? indent(hookLines.join('\n')) + '\n' : '') +
    '  return (\n' +
    indent(body, 2) +
    '\n  )\n}'
  return [result, ...lines, code].join('\n\n') + '\n'
}
