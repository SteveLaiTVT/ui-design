import { useState } from 'react'
import {
  notices,
  NoticeSample,
  TripShareSample,
  SongMenuSample,
  ReadingSample,
  AlbumSample,
} from './ConsumerSamples'
import {
  ArrowUpRight,
  Bell,
  Bookmark,
  Camera,
  Check,
  ChevronLeft,
  Cloud,
  Coffee,
  Compass,
  Download,
  Ellipsis,
  Eye,
  EyeOff,
  FileText,
  Heart,
  Home,
  Image,
  Languages,
  Link,
  LockKeyhole,
  Mail,
  MapPin,
  MessageCircle,
  Moon,
  MoreHorizontal,
  Music2,
  Palette,
  Plane,
  Plus,
  Search,
  Send,
  Share,
  Share2,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Star,
  Sun,
  Trash2,
  UserRound,
  Volume2,
  Wifi,
  WifiOff,
  X,
  Zap,
} from 'lucide-react'
import type { ComponentProps } from 'react'
import {
  Accordion,
  Alert,
  Avatar,
  AvatarGroup,
  Badge,
  Button,
  Calendar,
  Carousel,
  Checkbox,
  Chip,
  ControlPanel,
  DatePicker,
  Dialog,
  DialogClose,
  EmptyState,
  IconButton,
  ImageCard,
  Input,
  ListItem,
  Menu,
  MusicPlayer,
  Pagination,
  PinInput,
  Popover,
  ProductCard,
  ProfileCard,
  Progress,
  RadioGroup,
  Rating,
  SearchBar,
  Segmented,
  Select,
  Sheet,
  Skeleton,
  Slider,
  Stepper,
  Surface,
  Switch,
  TabBar,
  Tabs,
  Tag,
  Textarea,
  Tooltip,
  TopBar,
  useLuma,
  useToast,
  themeCSS,
} from '../lib'
import type { Intent, Size, Material, Shape, StatusIntent } from '../lib'
import { art, portraits, tracks, wallpapers } from './assets'
import { copyText, downloadFile, openComponent } from './utils'
import { findComponent, defaults, matches } from './catalog'
import type { ComponentId, Settings } from './catalog'

export const bottomOptions = [
  { value: 'home', label: '首页', icon: <Home /> },
  { value: 'explore', label: '发现', icon: <Compass /> },
  { value: 'likes', label: '喜欢', icon: <Heart /> },
  { value: 'me', label: '我的', icon: <UserRound /> },
]
const segmentOptions = [
  { value: 'day', label: '日' },
  { value: 'week', label: '周' },
  { value: 'month', label: '月' },
  { value: 'year', label: '年' },
]
const deliveryOptions = [
  { value: 'express', label: '快递配送' },
  { value: 'pickup', label: '到店自取' },
  { value: 'local', label: '同城速送' },
]
const places = ['上海', '杭州', '成都', '深圳', '北京', '广州'].map((value) => ({ value, label: value }))
const interestOptions = [
  ['旅行', Plane],
  ['音乐', Music2],
  ['摄影', Camera],
  ['咖啡', Coffee],
  ['设计', Palette],
  ['阅读', FileText],
  ['运动', Zap],
  ['电影', Image],
] as const
export const faq = [
  {
    value: 'open',
    title: '怎样更换主题色？',
    content: '在页面上方选择色点，或打开主题设置，从喜欢的照片中提取颜色。',
  },
  {
    value: 'dark',
    title: '支持跟随系统切换深色吗？',
    content: '支持。在主题设置中选择「系统」，界面就会跟随设备外观变化。',
  },
  {
    value: 'data',
    title: '取色时会上传照片吗？',
    content: '图片解码、采样和配色都在当前浏览器内完成，设置中只保存颜色值。',
  },
]
type ExampleProps = { id: ComponentId; settings?: Settings }
const ratio = (v: string) => (v === 'square' ? '1 / 1' : '3 / 2')
export const sampleBackground = (id: ComponentId, s?: Settings) => {
  const mat = s?.material ?? s?.variant
  if (id === 'MusicPlayer')
    return !s || s.variant === 'liquid' || s.variant === 'immersive' ? art.lake : undefined
  if (id === 'TabBar') return !s || s.variant === 'liquid' ? art.cosmos : undefined
  if (id === 'TopBar') return art.cove
  if (id === 'Surface') return art.lake
  if (['Button', 'Segmented'].includes(id) && mat === 'liquid') return art.cove
}
export function Sample({ id, settings }: ExampleProps) {
  const detail = !!settings
  const s = settings ?? defaults(findComponent(id)!)
  const value = <T,>(key: string) => s[key] as T
  const variant = <T,>() => value<T>('variant')
  const size = value<Size>('size'),
    shape = value<Shape>('shape'),
    intent = value<Intent>('intent'),
    material = value<Material>('material')
  const yes = (field: string) => s[field] === 'true'
  const disabled = yes('disabled')
  const { toast } = useToast()
  const theme = useLuma()
  const [flag, toggle] = useState(false)
  const [num, change] = useState(0)
  const [text, setText] = useState('')
  const [checked, setChecked] = useState(false)
  const notify = (message: string) => toast({ message, intent: 'success' })
  const share = async () => {
    const url = location.href.split('#')[0] + '#/components/' + id
    if (await copyText(url)) notify('组件链接已复制')
    else toast({ message: '复制受限，可从地址栏复制此链接', intent: 'info' })
  }
  if (!detail) {
    if (id === 'Toast') return <NoticeSample />
    if (id === 'Dialog') return <AlbumSample />
    if (id === 'Sheet') return <TripShareSample />
    if (id === 'Menu') return <SongMenuSample />
    if (id === 'Popover') return <ReadingSample />
  }
  switch (id) {
    case 'Button':
      if (!detail) return <ButtonSet />
      return (
        <Button
          variant={variant()}
          size={size}
          shape={shape}
          intent={intent}
          loading={yes('loading')}
          disabled={disabled}
          leading={!flag ? <Plus /> : <Check />}
          onClick={() => toggle(!flag)}
        >
          {flag ? '已添加' : '添加'}
        </Button>
      )
    case 'MusicPlayer':
      return (
        <MusicPlayer
          key={s.favorite}
          tracks={tracks}
          initialTime={detail ? 0 : 52}
          defaultFavorites={yes('favorite') ? [tracks[0].src] : []}
          variant={variant()}
        />
      )
    case 'ControlPanel':
      return (
        <ControlPanel
          variant={variant()}
          items={[
            {
              type: 'switch',
              label: '无线网络',
              icon: !flag ? <Wifi /> : <WifiOff />,
              props: { checked: !flag, onCheckedChange: (v) => toggle(!v), disabled, size },
            },
            {
              type: 'switch',
              label: '勿扰模式',
              icon: <Moon />,
              props: { defaultChecked: false, disabled, size },
            },
            {
              type: 'slider',
              label: '亮度',
              divider: true,
              icon: <Sun />,
              props: { defaultValue: 68, disabled, size },
            },
            {
              type: 'slider',
              label: '音量',
              icon: <Volume2 />,
              props: { defaultValue: 38, disabled, size },
            },
          ]}
        />
      )
    case 'ImageCard':
      return (
        <ImageCard
          src={art.alps}
          title="阿尔卑斯山"
          alt="阳光下的雪峰与绿色山谷"
          ratio={ratio(s.ratio)}
          variant={variant()}
          description={
            <>
              <MapPin size={14} />
              瑞士 · 采尔马特
            </>
          }
          action={
            yes('action') ? (
              <IconButton
                variant={s.variant === 'stacked' ? 'tonal' : 'liquid'}
                aria-label={flag ? '取消收藏景点' : '收藏景点'}
                aria-pressed={flag}
                onClick={() => {
                  toggle(!flag)
                  notify(flag ? '已取消收藏' : '已收藏到旅行清单')
                }}
              >
                <Bookmark fill={flag ? 'currentColor' : 'none'} />
              </IconButton>
            ) : null
          }
        />
      )
    case 'Input':
      if (!detail) return <InputSet />
      return (
        <Input
          label="电子邮箱"
          autoComplete="off"
          type="email"
          variant={variant()}
          size={size}
          shape={shape}
          placeholder="输入电子邮箱"
          leading={<Mail />}
          clearable
          defaultValue="hello@luma.design"
          success={s.state === 'success'}
          error={s.state === 'error' ? '邮箱格式有误，请检查后重试' : undefined}
          disabled={disabled}
        />
      )
    case 'TabBar':
      return <TabBar options={bottomOptions} variant={variant()} showLabels={yes('showLabels')} />
    case 'Chip':
      return <ChipSet settings={s} compact={detail} />
    case 'Avatar':
      if (!detail)
        return (
          <div className="avatar-samples">
            <div>
              {(['xl', 'lg', 'md', 'sm', 'xs'] as const).map((dim, i) => (
                <Avatar {...portraits[i]} key={dim} size={dim} status={i === 0 ? 'online' : undefined} />
              ))}
            </div>
            <div>
              <AvatarGroup items={portraits} max={4} />
              <span className="avatar-total">6 位成员</span>
            </div>
          </div>
        )
      if (yes('group'))
        return (
          <AvatarGroup
            items={[
              { ...portraits[0], status: s.status === 'none' ? undefined : value('status') },
              ...portraits.slice(1),
            ]}
            max={3}
            size={value('size')}
            shape={value('shape')}
          />
        )
      return (
        <Avatar
          {...portraits[0]}
          size={value('size')}
          shape={value('shape')}
          status={s.status === 'none' ? undefined : value('status')}
        />
      )
    case 'Progress':
      return detail ? (
        <Progress
          value={72}
          showValue={yes('showValue')}
          size={size}
          variant={variant()}
          intent={intent}
          label="上传进度"
        />
      ) : (
        <div className="progress-samples">
          <div>
            {(['primary', 'success', 'warning'] as const).map((color, i) => (
              <Progress
                key={color}
                value={[72, 50, 36][i]}
                intent={color}
                variant="ring"
                showValue
                label={['学习', '阅读', '运动'][i]}
              />
            ))}
          </div>
          <Progress label="每日目标" value={68} showValue />
        </div>
      )
    case 'Segmented':
      return (
        <div className="sample-stack">
          <Segmented
            options={segmentOptions}
            defaultValue="week"
            variant={variant()}
            size={size}
            shape={shape}
            disabled={disabled}
            aria-label="时间范围"
          />
          {!detail && (
            <Segmented
              aria-label="出行方式"
              variant="solid"
              options={[
                { value: 'plane', label: '航班', icon: <Plane /> },
                { value: 'hotel', label: '酒店', icon: <Home /> },
                { value: 'trip', label: '行程', icon: <MapPin /> },
              ]}
            />
          )}
        </div>
      )
    case 'ProductCard':
      return (
        <ProductCard
          src={art.headphones}
          title="Halo 头戴耳机"
          description="云雾白 · 主动降噪"
          price="¥ 899"
          material={material}
          variant={variant()}
          showFavorite={yes('showFavorite')}
          onAdd={() => {
            change(num + 1)
            notify('已加入购物袋，共 ' + (num + 1) + ' 件')
          }}
        />
      )
    case 'Rating':
      return (
        <div className="sample-stack center">
          <Rating
            size={detail ? size : 'lg'}
            defaultValue={4}
            variant={variant()}
            disabled={disabled}
            readOnly={yes('readOnly')}
          />
          {!detail && (
            <>
              <Rating variant="heart" defaultValue={3} />
              <Rating variant="like" defaultValue={5} size="sm" />
            </>
          )}
        </div>
      )
    case 'Switch':
      return detail ? (
        <Switch
          label="消息通知"
          size={size}
          variant={variant()}
          intent={intent}
          disabled={disabled}
          defaultChecked
        />
      ) : (
        <div className="sample-lines">
          {(['solid', 'symbol', 'slim'] as const).map((v, i) => (
            <div key={v}>
              <span>{['消息通知', '自动更新', '同步到云端'][i]}</span>
              <Switch
                aria-label={['消息通知', '自动更新', '同步到云端'][i]}
                defaultChecked={i !== 1}
                variant={v}
              />
            </div>
          ))}
        </div>
      )
    case 'Slider':
      return (
        <div className="sample-stack">
          <Slider
            label="音量"
            showValue={detail}
            size={size}
            variant={variant()}
            intent={intent}
            marks={yes('marks')}
            step={yes('marks') ? 10 : 1}
            disabled={disabled}
            defaultValue={62}
          />
          {!detail && (
            <>
              <Slider variant="filled" aria-label="低音" defaultValue={40} intent="neutral" />
              <Slider aria-label="节奏" marks defaultValue={80} step={10} />
            </>
          )}
        </div>
      )
    case 'Checkbox':
      return (
        <div className="sample-stack align-start">
          <Checkbox
            label="保存到我的收藏"
            size={size}
            shape={value('shape')}
            defaultChecked
            indeterminate={yes('indeterminate')}
            disabled={disabled}
          />
          {!detail && (
            <>
              <Checkbox label="仅在无线网络下下载" shape="circle" />
              <Checkbox label="自动同步到其他设备" disabled defaultChecked />
            </>
          )}
        </div>
      )
    case 'Carousel':
      return (
        <Carousel
          slides={wallpapers.slice(3).concat(wallpapers.slice(0, 3))}
          controls={value('controls')}
          ratio={ratio(s.ratio)}
          aria-label="旅行风景"
        />
      )
    case 'Tag':
      return detail ? (
        <Tag variant={variant()} size={size} intent={intent} shape={shape}>
          限时优惠
        </Tag>
      ) : (
        <div className="tag-samples">
          {(['primary', 'success', 'warning', 'danger', 'info', 'neutral'] as const).map((v, i) => (
            <Tag key={v} intent={v} shape="pill">
              {[<Sparkles />, <Check />, <Zap />, <Heart />, <Cloud />, <LockKeyhole />][i]}
              {['精选', '已完成', '限时', '热门', '已同步', '私密'][i]}
            </Tag>
          ))}
        </div>
      )
    case 'RadioGroup':
      return (
        <RadioGroup
          variant={variant()}
          aria-label="配送方式"
          layout={value('layout')}
          size={size}
          options={deliveryOptions}
          defaultValue="express"
          disabled={disabled}
        />
      )
    case 'Stepper':
      return detail ? (
        <Stepper
          size={size}
          variant={variant()}
          defaultValue={3}
          step={Number(s.step)}
          disabled={disabled}
          aria-label="商品数量"
        />
      ) : (
        <div className="sample-stack center">
          <Stepper defaultValue={2} aria-label="浅底数量" />
          <Stepper variant="outline" aria-label="描边数量" defaultValue={5} />
          <Stepper variant="separate" defaultValue={3} aria-label="分离数量" />
        </div>
      )
    case 'SearchBar':
      return (
        <div className="sample-stack">
          <SampleSearch settings={s} />
          {!detail && (
            <SearchBar
              shape="rounded"
              variant="outline"
              leading={<MapPin />}
              aria-label="搜索城市"
              placeholder="搜索城市"
              value={text}
              onValueChange={setText}
              onSearch={(term) =>
                toast({
                  message: places.find((p) => p.value.includes(term))?.value ?? '未找到城市',
                  intent: 'info',
                })
              }
            />
          )}
        </div>
      )
    case 'Badge':
      return (
        <div className="sample-row">
          {[Bell, MessageCircle, ShoppingBag].slice(0, detail ? 1 : 3).map((Icon, i) => (
            <Badge
              key={i}
              intent={i === 2 ? 'primary' : intent}
              count={i === 2 ? 120 : Number(s.count)}
              dot={i === 1 || yes('dot')}
            >
              <span className="demo-badge-icon">
                <Icon />
              </span>
            </Badge>
          ))}
        </div>
      )
    case 'PinInput':
      return (
        <div className="sample-stack center">
          <PinInput
            key={s.length}
            size={size}
            variant={variant()}
            length={Number(s.length)}
            disabled={disabled}
            masked={yes('masked')}
            defaultValue={detail ? '' : '285'}
            onComplete={() => notify('验证码输入完成')}
          />
          {!detail && (
            <PinInput length={4} masked defaultValue="4251" aria-label="安全码" variant="filled" />
          )}
        </div>
      )
    case 'Select':
      return (
        <div className="sample-stack">
          <Select
            size={size}
            variant={variant()}
            disabled={disabled}
            aria-label="城市"
            placeholder="选择城市"
            options={places}
            defaultValue="杭州"
          />
          {!detail && (
            <Select
              variant="filled"
              aria-label="配送"
              options={deliveryOptions}
              placeholder="选择配送方式"
            />
          )}
        </div>
      )
    case 'Tabs':
      return (
        <Tabs
          size={size}
          variant={variant()}
          stretch={yes('stretch')}
          options={['推荐', '关注', '附近'].map((label, i) => ({
            label,
            value: label,
            content: (
              <div className="tab-row">
                <img src={[art.lake, art.alps, art.cove][i]} alt="" />
                <div>
                  <strong>{['湖畔暮色', '徒步雪山', '海风吹过的夏天'][i]}</strong>
                  <small>{['风景摄影', '山野漫记', '周末旅行'][i]}</small>
                </div>
              </div>
            ),
          }))}
        />
      )
    case 'ListItem':
      return (
        <div>
          {[UserRound, Bell, Languages].map((Icon, i) => {
            const title = ['个人资料', '通知设置', '语言偏好'][i]
            return (
              <ListItem
                key={i}
                size={size}
                arrow={yes('arrow')}
                divider={yes('divider')}
                disabled={disabled}
                title={title}
                leading={
                  <span className="small-tile">
                    <Icon />
                  </span>
                }
                onClick={() => change(i + 1)}
              />
            )
          })}
          <Dialog
            title={['', '个人资料', '通知设置', '语言偏好'][num]}
            open={!!num}
            onOpenChange={(v) => {
              if (!v) change(0)
            }}
          >
            {
              [
                null,
                <ProfileCard avatar={portraits[0]} name="林夏" bio="记录日常的光。" />,
                <Switch label="接收消息通知" defaultChecked />,
                <RadioGroup
                  label="界面语言"
                  options={[
                    { value: 'zh', label: '简体中文' },
                    { value: 'en', label: 'English' },
                  ]}
                  defaultValue="zh"
                />,
              ][num]
            }
          </Dialog>
        </div>
      )
    case 'Textarea':
      return (
        <Textarea
          label="分享想法"
          placeholder="留下你想说的话…"
          maxLength={100}
          size={size}
          disabled={disabled}
          variant={variant()}
          showCount={yes('showCount')}
        />
      )
    case 'TopBar':
      return (
        <TopBar
          material={material}
          align={value('align')}
          title={flag ? '照片' : '相册'}
          leading={
            <IconButton
              aria-label={flag ? '返回相册' : '打开照片'}
              variant="ghost"
              size="sm"
              onClick={() => toggle(!flag)}
            >
              {flag ? <ChevronLeft /> : <Image />}
            </IconButton>
          }
          trailing={
            <IconButton size="sm" aria-label="分享相册" variant="ghost" onClick={share}>
              <Share />
            </IconButton>
          }
        />
      )
    case 'Alert':
      return (
        <div className="sample-stack">
          {flag ? (
            <Button variant="tonal" onClick={() => toggle(false)}>
              再次显示
            </Button>
          ) : (
            <Alert
              title={
                {
                  info: '有新的版本可用',
                  success: '更改已保存',
                  warning: '存储空间不足',
                  danger: '网络连接中断',
                }[value<StatusIntent>('intent')]
              }
              variant={variant()}
              intent={value('intent')}
              onClose={yes('closable') ? () => toggle(true) : undefined}
            />
          )}
          {!detail && !checked && (
            <Alert title="文件上传成功" intent="success" onClose={() => setChecked(true)} />
          )}
        </div>
      )
    case 'Toast': {
      const level = value<StatusIntent>('intent')
      return (
        <Button
          onClick={() =>
            toast({
              intent: level,
              message: notices[level],
              duration: Number(s.duration),
              action: yes('undo') ? { label: '撤销', onClick: () => toast('已撤销') } : undefined,
            })
          }
        >
          显示轻提示
        </Button>
      )
    }
    case 'Dialog':
      return (
        <Dialog
          trigger={<Button variant="tonal">打开对话框</Button>}
          size={size}
          material={material}
          showClose={yes('showClose')}
          title="删除这张照片？"
          description="照片将从当前相册中移除，30 天内可从最近删除中恢复。"
          footer={
            <>
              <DialogClose asChild>
                <Button variant="tonal" intent="neutral">
                  取消
                </Button>
              </DialogClose>
              <DialogClose asChild>
                <Button
                  intent="danger"
                  onClick={() =>
                    toast({
                      message: '照片已移除',
                      action: { label: '撤销', onClick: () => notify('照片已恢复') },
                    })
                  }
                >
                  删除
                </Button>
              </DialogClose>
            </>
          }
        />
      )
    case 'Sheet':
      return (
        <Sheet
          trigger={
            <Button variant="tonal" leading={<Share2 />}>
              分享给朋友
            </Button>
          }
          title="分享组件"
          side={value('side')}
          material={material}
          size={size}
        >
          <div className="sheet-items">
            <DialogClose asChild>
              <ListItem leading={<Link size={20} />} title="复制链接" onClick={share} />
            </DialogClose>
            <DialogClose asChild>
              <ListItem
                leading={<Download size={20} />}
                title="保存当前主题"
                onClick={() => downloadFile('luma-theme.css', themeCSS(theme))}
              />
            </DialogClose>
          </div>
        </Sheet>
      )
    case 'Menu':
      return (
        <Menu
          align={value('align')}
          trigger={
            <Button intent="neutral" variant="tonal" leading={<Ellipsis />}>
              更多操作
            </Button>
          }
          items={[
            { key: 'copy', label: '复制链接', icon: <Link />, onSelect: share },
            {
              key: 'star',
              label: flag ? '取消收藏' : '加入收藏',
              icon: <Star />,
              onSelect: () => {
                toggle(!flag)
                notify(flag ? '已取消收藏' : '已加入收藏')
              },
            },
            ...(yes('danger')
              ? [
                  {
                    key: 'remove',
                    label: '移除',
                    icon: <Trash2 />,
                    divider: true,
                    danger: true,
                    onSelect: () =>
                      toast({
                        message: '已移除',
                        action: { label: '撤销', onClick: () => notify('已撤销') },
                      }),
                  },
                ]
              : []),
          ]}
        />
      )
    case 'Popover':
      return (
        <Popover
          aria-label="偏好设置"
          side={value('side')}
          material={material}
          trigger={
            <Button intent="neutral" variant="outline" leading={<SlidersHorizontal />}>
              偏好设置
            </Button>
          }
        >
          <div className="popover-example">
            <Switch label="显示歌词" checked={flag} onCheckedChange={toggle} />
            <Switch label="循环播放" checked={checked} onCheckedChange={setChecked} />
          </div>
        </Popover>
      )
    case 'Accordion':
      return <Accordion variant={variant()} items={faq} multiple={yes('multiple')} />
    case 'Pagination':
      return <Pagination size={size} variant={variant()} pages={Number(s.pages)} defaultValue={2} />
    case 'EmptyState': {
      const state = [
        ['还没有收藏', '浏览组件', <Bookmark />],
        ['找不到相关内容', '重新搜索', <Search />],
        ['购物袋是空的', '看看商品', <ShoppingBag />],
      ][s.view === 'bag' ? 2 : s.view === 'search' ? 1 : 0]
      return (
        <EmptyState
          size={size}
          title={state[0]}
          icon={state[2]}
          action={
            <Button
              size="sm"
              variant="tonal"
              onClick={() =>
                openComponent(
                  s.view === 'bag' ? 'ProductCard' : s.view === 'search' ? 'SearchBar' : 'ImageCard',
                )
              }
            >
              {state[1]}
            </Button>
          }
        />
      )
    }
    case 'Surface':
      return (
        <Surface material={material} radius={value('radius')} className="demo-surface">
          <Sparkles />
          <strong>
            {findComponent('Surface')!.controls[0].values.find((v) => v.id === s.material)?.label}材质
          </strong>
        </Surface>
      )
    case 'Skeleton':
      return detail ? (
        <Skeleton
          width={s.variant === 'circle' ? 74 : '88%'}
          variant={variant()}
          animated={yes('animated')}
        />
      ) : (
        <div className="skeleton-demo">
          <div>
            <Skeleton variant="circle" />
            <div>
              <Skeleton width="62%" />
              <Skeleton height={10} />
            </div>
          </div>
          <Skeleton variant="block" height={88} />
        </div>
      )
    case 'Tooltip':
      return (
        <div className="sample-row">
          {[Heart, Bookmark, Send].map((Icon, i) => {
            const a = ['喜欢', '收藏', '发送'][i]
            return (
              <Tooltip
                key={a}
                side={value('side')}
                delay={Number(s.delay)}
                trigger={
                  <IconButton aria-label={a} onClick={() => notify('已' + a)}>
                    <Icon />
                  </IconButton>
                }
              >
                {a}
              </Tooltip>
            )
          })}
        </div>
      )
    case 'Calendar':
      return <Calendar variant={variant()} firstDay={Number(s.firstDay) as 0 | 1} />
    case 'DatePicker':
      return (
        <div className="sample-stack">
          <DatePicker variant={variant()} disabled={disabled} placeholder="选择出发日期" />
          {!detail && <DatePicker variant="filled" defaultValue="2027-03-15" aria-label="行程日期" />}
        </div>
      )
    case 'ProfileCard':
      return (
        <ProfileCard
          material={material}
          variant={variant()}
          name="林夏"
          avatar={portraits[0]}
          verified={yes('verified')}
          bio="旅行摄影师"
        />
      )
  }
}
function ButtonSet() {
  const [saved, setSaved] = useState(false)
  const [liked, setLiked] = useState(true)
  const [star, setStar] = useState(false)
  const [pinned, setPinned] = useState(false)
  const { toast } = useToast()
  const theme = useLuma()
  const share = async () => {
    const ok = await copyText(location.href.split('#')[0] + '#/components/Button')
    toast(ok ? '按钮组件链接已复制' : { message: '无法访问剪贴板，请用地址栏复制', intent: 'info' })
  }
  const getTheme = () => downloadFile('luma-theme.css', themeCSS(theme))
  return (
    <div className="button-samples">
      <div>
        <Button leading={saved ? <Check /> : <Plus />} onClick={() => setSaved(!saved)}>
          {saved ? '已添加' : '添加'}
        </Button>
        <Button leading={<Download />} variant="tonal" onClick={getTheme} title="下载主题 CSS">
          下载
        </Button>
        <Button leading={<Share />} variant="outline" intent="neutral" onClick={share}>
          分享
        </Button>
      </div>
      <div>
        <IconButton
          className="pink-button"
          aria-label={liked ? '取消喜欢' : '喜欢'}
          aria-pressed={liked}
          onClick={() => setLiked(!liked)}
        >
          <Heart fill={liked ? 'currentColor' : 'none'} />
        </IconButton>
        <IconButton
          className="gold-button"
          aria-label={star ? '取消星标' : '星标'}
          aria-pressed={star}
          onClick={() => setStar(!star)}
        >
          <Star fill={star ? 'currentColor' : 'none'} />
        </IconButton>
        <IconButton
          intent="primary"
          aria-label={pinned ? '移除书签' : '加入书签'}
          aria-pressed={pinned}
          onClick={() => setPinned(!pinned)}
        >
          <Bookmark fill={pinned ? 'currentColor' : 'none'} />
        </IconButton>
        <IconButton variant="solid" aria-label="发送链接" onClick={share}>
          <Send />
        </IconButton>
        <Menu
          trigger={
            <IconButton aria-label="更多操作">
              <MoreHorizontal />
            </IconButton>
          }
          items={[
            {
              key: 'reset',
              label: '重置按钮',
              icon: <X />,
              onSelect: () => {
                setSaved(false)
                setLiked(true)
                setStar(false)
                setPinned(false)
              },
            },
            {
              key: 'doc',
              label: '查看变体',
              icon: <ArrowUpRight />,
              onSelect: () => openComponent('Button'),
            },
          ]}
        />
      </div>
    </div>
  )
}

function InputSet() {
  const [visible, setVisible] = useState(false)
  const [mail, setMail] = useState('hello@luma.design')
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)
  return (
    <div className="input-samples">
      <SampleSearch />
      <Input
        type="email"
        leading={<Mail />}
        aria-label="示例邮箱"
        placeholder="电子邮箱"
        value={mail}
        autoComplete="off"
        onValueChange={setMail}
        success={valid}
        error={!valid && mail ? '请输入完整邮箱' : undefined}
        wrapperClassName={valid ? 'sample-highlight' : ''}
      />
      <Input
        type={visible ? 'text' : 'password'}
        leading={<LockKeyhole />}
        aria-label="示例密码"
        placeholder="密码"
        defaultValue="Luma1234"
        autoComplete="new-password"
        trailing={
          <button
            type="button"
            aria-label={visible ? '隐藏密码' : '显示密码'}
            onClick={() => setVisible(!visible)}
          >
            {visible ? <EyeOff /> : <Eye />}
          </button>
        }
      />
    </div>
  )
}

function SampleSearch({ settings: s }: { settings?: Settings }) {
  const [term, change] = useState('')
  const [active, setActive] = useState(false)
  const { toast } = useToast()
  const list = term.trim() ? matches(term).slice(0, 4) : []
  const run = () => {
    if (list.length) openComponent(list[0].id)
    else if (!term.trim()) window.dispatchEvent(new Event('luma:search'))
    else toast({ intent: 'info', message: '没有找到匹配的组件' })
  }
  return (
    <div className="sample-search">
      <SearchBar
        value={term}
        onValueChange={change}
        onSearch={run}
        aria-label="在组件中搜索"
        placeholder="搜索你感兴趣的内容"
        autoComplete="off"
        onFocus={() => setActive(true)}
        onBlur={() => setActive(false)}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && term) {
            e.preventDefault()
            e.stopPropagation()
            change('')
          }
        }}
        variant={(s?.variant as ComponentProps<typeof Input>['variant']) ?? 'filled'}
        shape={(s?.shape as Shape) ?? 'rounded'}
        size={(s?.size as Size) ?? 'md'}
        disabled={s?.disabled === 'true'}
      />
      {term.trim() && active && (
        <div className="sample-results">
          {list.length ? (
            list.map((c) => (
              <button
                type="button"
                key={c.id}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  openComponent(c.id)
                  change('')
                }}
              >
                {c.title} <small>{c.id}</small>
              </button>
            ))
          ) : (
            <span>未找到组件</span>
          )}
        </div>
      )}
    </div>
  )
}

function ChipSet({ settings: s, compact }: { settings: Settings; compact: boolean }) {
  const [hidden, set] = useState<string[]>([])
  return (
    <div className="chip-samples">
      {interestOptions
        .slice(0, compact ? 4 : 8)
        .filter(([label]) => !hidden.includes(label))
        .map(([label, Icon], i) => (
          <Chip
            key={label}
            size={s.size as Size}
            disabled={s.disabled === 'true'}
            variant={s.variant as ComponentProps<typeof Chip>['variant']}
            icon={<Icon />}
            defaultChecked={i === 0 || i === 2}
            removeLabel={'移除' + label}
            onRemove={s.removable === 'true' ? () => set([...hidden, label]) : undefined}
          >
            {label}
          </Chip>
        ))}
      {hidden.length > 0 && (
        <Button size="sm" variant="ghost" onClick={() => set([])}>
          恢复
        </Button>
      )}
    </div>
  )
}
