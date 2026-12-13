import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import {
  ChevronLeft,
  CircleAlert,
  CircleCheck,
  CircleX,
  Copy,
  Globe,
  Heart,
  Image,
  Info,
  Link,
  MoreHorizontal,
  Plane,
  Share,
  Star,
  Trash2,
  UserRound,
  X,
} from 'lucide-react'

import {
  Accordion,
  Avatar,
  Button,
  Calendar,
  Checkbox,
  Chip,
  IconButton,
  Input,
  ListItem,
  LumaProvider,
  PinInput,
  ProfileCard,
  SearchBar,
  Select,
  Surface,
  Switch,
  ToastProvider,
  TopBar,
  createTheme,
} from '../../src/lib'
import type { StatusIntent } from '../../src/lib'
import { Sample, sampleBackground, faq } from '../../src/site/Samples'
import { art, portraits } from '../../src/site/assets'
import { collections } from './variants'
import type { Variation } from './variants'
import { capture } from './vector'
import { Scenes } from '../../src/site/Scenes'
import { defaults as preferences } from '../../src/site/utils'
import type { ScreenSpec } from './model'
import type { ComponentSpec } from './model'
import '../../src/lib/defaults.generated.css'
import '../../src/lib/01-base.css'
import '../../src/lib/02-actions.css'
import '../../src/lib/03-input.css'
import '../../src/lib/04-navigation.css'
import '../../src/lib/05-display.css'
import '../../src/lib/06-overlays.css'
import '../../src/lib/07-media.css'
import '../../src/lib/08-patterns.css'
import '../../src/lib/99-accessibility.css'
import '../../src/site/site.css'
import '../../src/site/gallery.css'
import '../../src/site/pages.css'
import './studio.css'

function StudioContent({ row }: { row: Variation }) {
  const { id, settings: s } = row
  const get = <T,>(name: string) => s[name] as T
  const variant = <T,>() => get<T>('variant')
  switch (id) {
    case 'Switch':
      return (
        <Switch
          aria-label="开关"
          variant={variant()}
          size={get('size')}
          defaultChecked={s.state !== 'off'}
          disabled={s.state === 'disabled'}
        />
      )
    case 'Checkbox':
      return (
        <Checkbox
          label="保存到收藏夹"
          shape={get('shape')}
          defaultChecked={s.state === 'on' || s.state === 'disabled'}
          indeterminate={s.state === 'mixed'}
          disabled={s.state === 'disabled'}
        />
      )
    case 'Input':
      return (
        <Input
          label="电子邮箱"
          className="input-for-export"
          defaultValue={s.state === 'error' ? 'hello@' : 'hello@luma.design'}
          leading={<Globe />}
          variant={variant()}
          success={s.state === 'success'}
          error={s.state === 'error' ? '请填写完整邮箱地址' : undefined}
          disabled={s.state === 'disabled'}
        />
      )
    case 'Avatar':
      return (
        <Avatar
          {...portraits[0]}
          shape={get('shape')}
          size={get('size')}
          status={s.status === 'none' ? undefined : 'online'}
        />
      )
    case 'Chip':
      return (
        <Chip
          icon={<Plane />}
          defaultChecked={s.state !== 'default'}
          variant={variant()}
          onRemove={s.state === 'remove' ? () => {} : undefined}
        >
          旅行
        </Chip>
      )
    case 'PinInput':
      return <PinInput defaultValue="284" variant={variant()} length={Number(s.length)} />
    case 'ListItem':
      return (
        <ListItem
          leading={<Avatar shape="rounded" size="md" fallback={<UserRound size={20} />} />}
          title="个人资料"
          description="头像与昵称"
          arrow={s.arrow === 'true'}
          size={get('size')}
        />
      )
    case 'Select':
      return (
        <Select
          options={[{ label: '杭州', value: 'hz' }]}
          defaultValue={s.state === 'selected' ? 'hz' : undefined}
          placeholder="选择城市"
          variant={variant()}
        />
      )
    case 'SearchBar':
      return (
        <SearchBar
          variant={variant()}
          defaultValue={s.state === 'query' ? '山间民宿' : ''}
          placeholder="搜索目的地"
        />
      )
    case 'Accordion':
      return (
        <Accordion variant={variant()} items={faq} defaultValue={s.state === 'open' ? ['open'] : []} />
      )
    case 'Calendar':
      return <Calendar variant={variant()} defaultValue="2028-02-18" />
    case 'ProfileCard':
      return (
        <ProfileCard
          avatar={portraits[0]}
          name="林夏"
          verified
          bio="旅行摄影师"
          variant={variant()}
          material="soft"
          defaultChecked={s.state === 'following'}
        />
      )
    case 'TopBar':
      return (
        <TopBar
          material={get('material')}
          title="旅行相册"
          leading={
            <IconButton variant="ghost" size="sm" aria-label="返回">
              <ChevronLeft />
            </IconButton>
          }
          trailing={
            <IconButton variant="ghost" size="sm" aria-label="分享">
              <Share />
            </IconButton>
          }
        />
      )
    case 'Dialog':
      return (
        <Surface
          className="lu-dialog export-dialog"
          data-variant="dialog"
          radius="xl"
          material={get('material')}
        >
          <div className="lu-dialog-head">
            <strong className="lu-dialog-title">删除这张照片？</strong>
            <IconButton size="sm" aria-label="关闭">
              <X />
            </IconButton>
          </div>
          <div className="lu-dialog-desc">照片将从当前相册中移除，30 天内可从最近删除中恢复。</div>
          <div className="lu-dialog-footer">
            <Button variant="tonal" intent="neutral">
              取消
            </Button>
            <Button intent="danger">删除</Button>
          </div>
        </Surface>
      )
    case 'Sheet':
      return (
        <Surface
          className="lu-dialog export-dialog"
          data-variant={s.side === 'bottom' ? 'bottom' : 'side'}
          radius="xl"
        >
          {s.side === 'bottom' && <div className="lu-sheet-handle" />}
          <div className="lu-dialog-head">
            <strong className="lu-dialog-title">分享照片</strong>
            <IconButton size="sm" aria-label="关闭">
              <X />
            </IconButton>
          </div>
          <div className="lu-dialog-body">
            <ListItem title="复制链接" leading={<Link size={19} />} />
            <ListItem title="保存图片" leading={<Image size={19} />} />
          </div>
        </Surface>
      )
    case 'Menu':
      return (
        <div className="lu-menu">
          <div className="lu-menu-item">
            <Copy />
            复制链接
          </div>
          <div className="lu-menu-item">
            <Star />
            加入收藏
          </div>
          {s.danger === 'true' ? (
            <div className="lu-menu-item" data-danger="true" data-divider="true">
              <Trash2 />
              移除
            </div>
          ) : (
            <div className="lu-menu-item">
              <MoreHorizontal />
              更多操作
            </div>
          )}
        </div>
      )
    case 'Toast': {
      const intent = get<StatusIntent>('intent')
      const Mark = { success: CircleCheck, info: Info, warning: CircleAlert, danger: CircleX }[intent]
      return (
        <div className="lu-toast" data-intent={intent}>
          <Mark />
          <span>
            {
              {
                success: '已保存到收藏夹',
                info: '已复制链接',
                warning: '请先选择一张图片',
                danger: '保存失败，请重试',
              }[intent]
            }
          </span>
          <span className="lu-toast-close">
            <X />
          </span>
        </div>
      )
    }
    case 'Popover':
      return (
        <Surface className="lu-popover" material={get('material')} radius="md">
          <div className="popover-example">
            <Switch label="显示歌词" defaultChecked />
            <Switch label="循环播放" />
          </div>
        </Surface>
      )
    case 'Tooltip': {
      return (
        <div className="export-tip" data-side={s.side}>
          <div className="lu-tooltip">喜欢</div>
          <IconButton aria-label="喜欢">
            <Heart />
          </IconButton>
        </div>
      )
    }
  }
  return <Sample id={id} settings={s} />
}

const fixed: Partial<Record<Variation['id'], number>> = {
  MusicPlayer: 320,
  ControlPanel: 310,
  ImageCard: 330,
  Input: 302,
  TabBar: 340,
  Segmented: 300,
  ProductCard: 320,
  Slider: 290,
  Carousel: 316,
  RadioGroup: 330,
  SearchBar: 305,
  PinInput: 300,
  Select: 300,
  Tabs: 310,
  ListItem: 312,
  Textarea: 310,
  TopBar: 360,
  Alert: 316,
  Dialog: 352,
  Sheet: 352,
  Menu: 185,
  Accordion: 320,
  Pagination: 315,
  Surface: 300,
  Calendar: 290,
  DatePicker: 280,
  ProfileCard: 318,
}
function Row({ row }: { row: Variation }) {
  const { id, settings } = row
  const width =
    id === 'Progress' && settings.variant === 'line'
      ? 285
      : id === 'ProductCard' && settings.variant === 'vertical'
        ? 220
        : id === 'Skeleton' && settings.variant !== 'circle'
          ? 255
          : fixed[id]
  const photo = sampleBackground(id, settings)
  const bg =
    photo ??
    (['Dialog', 'Popover'].includes(id) && ['frosted', 'liquid'].includes(settings.material)
      ? art.cove
      : null)
  const content = (
    <div
      className="design-cell"
      data-id={id}
      data-focus={settings.state === 'focus'}
      style={{ width: width ?? 'max-content' }}
    >
      <StudioContent row={row} />
    </div>
  )
  return (
    <div
      className="export-root"
      data-label={id}
      data-photo={!!bg}
      style={bg ? { backgroundImage: 'url(' + bg + ')' } : undefined}
    >
      {content}
    </div>
  )
}
const root = createRoot(document.getElementById('artboard')!)
const nextFrame = () => new Promise<void>((done) => requestAnimationFrame(() => done()))
async function run(
  index: number,
  mode: 'light' | 'dark' = 'light',
  radius: 'regular' | 'compact' | 'rounded' = 'regular',
) {
  const { item, variants } = collections[index]
  flushSync(() =>
    root.render(
      <LumaProvider mode={mode} radius={radius} motion="reduced">
        <ToastProvider>
          {variants.map((row, i) => (
            <Row key={item.id + i} row={row} />
          ))}
        </ToastProvider>
      </LumaProvider>,
    ),
  )
  await Promise.all([...document.images].map((img) => img.decode()))
  await document.fonts.ready
  await nextFrame()
  await nextFrame()
  const scheme = createTheme({ mode })
  const boxes = [...document.querySelectorAll<HTMLElement>('.export-root')]
  const output: ComponentSpec = {
    id: item.id,
    title: item.title,
    group: item.group,
    description: item.desc,
    variants: boxes.map((node, i) => ({
      props: variants[i].props,
      content: capture(node, scheme.colors),
    })),
  }
  return output
}
async function screens(
  mode: 'light' | 'dark' = 'light',
  radius: 'regular' | 'compact' | 'rounded' = 'regular',
): Promise<ScreenSpec[]> {
  flushSync(() =>
    root.render(
      <LumaProvider className="app layout-screens" mode={mode} radius={radius} motion="reduced">
        <ToastProvider>
          <Scenes prefs={{ ...preferences, mode, radius }} onTheme={() => {}} patch={() => {}} />
        </ToastProvider>
      </LumaProvider>,
    ),
  )
  await document.fonts.ready
  await Promise.all([...document.images].map((image) => image.decode()))
  await nextFrame()
  await nextFrame()
  const colors = createTheme({ mode }).colors
  return [...document.querySelectorAll<HTMLElement>('.device')].map((device, index) => {
    const id = ['Travel', 'Music', 'Shop'][index]
    const title = ['旅行探索', '音乐播放', '商品详情'][index]
    const content = capture(device, colors)
    content.name = title
    return { id, title, content }
  })
}
Object.assign(window, { run, count: collections.length, screens })
