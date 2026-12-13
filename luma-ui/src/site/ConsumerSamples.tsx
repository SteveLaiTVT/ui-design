import { useState } from 'react'
import {
  Bookmark,
  Download,
  Ellipsis,
  Heart,
  ImageMinus,
  Link,
  RotateCcw,
  Share2,
  Trash2,
  Type,
} from 'lucide-react'
import {
  Avatar,
  AvatarGroup,
  Button,
  Dialog,
  DialogClose,
  EmptyState,
  IconButton,
  ImageCard,
  ListItem,
  Menu,
  Popover,
  Sheet,
  Slider,
  Surface,
  Switch,
  Toast,
  useToast,
} from '../lib'
import type { StatusIntent } from '../lib'
import { art, portraits, tracks } from './assets'
import { copyText } from './utils'

export const notices: Record<StatusIntent, string> = {
  success: '已保存到收藏夹',
  info: '已复制链接',
  warning: '请先选择一张图片',
  danger: '保存失败，请重试',
}

export function NoticeSample() {
  const [state, choose] = useState<StatusIntent | null>('success')
  const [rev, bump] = useState(0)
  return (
    <div className="notice-sample">
      <div>
        {state ? (
          <Toast
            key={rev}
            intent={state}
            message={notices[state]}
            onDismiss={() => choose(null)}
            duration={rev ? 3000 : 0}
          />
        ) : (
          <span>选择下方状态查看轻提示</span>
        )}
      </div>
      <div className="tag-samples">
        {(['success', 'info', 'warning', 'danger'] as const).map((level, i) => (
          <Button
            key={level}
            size="sm"
            onClick={() => {
              choose(level)
              bump(rev + 1)
            }}
            intent={level}
            variant="tonal"
          >
            {['成功', '信息', '提醒', '失败'][i]}
          </Button>
        ))}
      </div>
    </div>
  )
}

export function AlbumSample() {
  const [removed, remove] = useState(false)
  const { toast } = useToast()
  const restore = () => remove(false)
  if (removed)
    return (
      <EmptyState
        size="sm"
        title="照片已从相册移除"
        icon={<ImageMinus />}
        action={
          <Button size="sm" variant="tonal" leading={<RotateCcw />} onClick={restore}>
            恢复照片
          </Button>
        }
      />
    )
  return (
    <ImageCard
      className="album-sample"
      src={art.cosmos}
      alt="晴空下的橙色花朵"
      title="夏日花开"
      description="旅行相册"
      ratio="1.82"
      action={
        <Dialog
          size="sm"
          title="移除这张照片？"
          description="将从示例相册中移除「夏日花开」，随时可以恢复。"
          trigger={
            <IconButton size="sm" variant="liquid" aria-label="移除照片">
              <Trash2 />
            </IconButton>
          }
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
                  onClick={() => {
                    remove(true)
                    toast({ message: '照片已移除', action: { label: '撤销', onClick: restore } })
                  }}
                >
                  移除照片
                </Button>
              </DialogClose>
            </>
          }
        />
      }
    />
  )
}

export function TripShareSample() {
  const { toast } = useToast()
  const copy = async () => {
    const success = await copyText(location.href.split('#')[0] + '#/scenes/travel')
    toast(success ? '旅行示例链接已复制' : { intent: 'info', message: '当前环境不支持复制' })
  }
  const save = () => {
    const link = document.createElement('a')
    link.download = '雪山牧场.webp'
    link.href = art.alps
    document.body.appendChild(link)
    link.click()
    link.remove()
  }
  return (
    <div className="trip-share-sample">
      <AvatarGroup items={portraits.slice(0, 4)} size={43} />
      <strong>周末去看雪山</strong>
      <Sheet
        trigger={
          <Button variant="tonal" leading={<Share2 />}>
            分享给朋友
          </Button>
        }
        title="分享旅行灵感"
      >
        <div className="trip-share-cover">
          <img src={art.alps} alt="阿尔卑斯山" />
          <span>
            周末去看雪山<small>瑞士 · 采尔马特</small>
          </span>
        </div>
        <DialogClose asChild>
          <ListItem leading={<Link size={19} />} title="复制旅行示例链接" onClick={copy} />
        </DialogClose>
        <DialogClose asChild>
          <ListItem leading={<Download size={19} />} title="保存封面图片" onClick={save} />
        </DialogClose>
      </Sheet>
    </div>
  )
}

export function SongMenuSample() {
  const [likes, like] = useState<number[]>([])
  const [hidden, hide] = useState<number[]>([])
  const { toast } = useToast()
  const act = async (action: string, index: number) => {
    if (action === 'favorite')
      like((old) => (old.includes(index) ? old.filter((n) => n !== index) : [...old, index]))
    if (action === 'copy') {
      const done = await copyText(location.href.split('#')[0] + '#/scenes/music/' + index)
      toast(done ? '歌曲链接已复制' : { intent: 'info', message: '当前环境不支持复制' })
    }
    if (action === 'remove') {
      hide((old) => [...old, index])
      toast({
        message: '已从列表移除',
        action: { label: '撤销', onClick: () => hide((old) => old.filter((n) => n !== index)) },
      })
    }
  }
  return (
    <div className="song-menu-sample">
      {tracks.map((t, i) =>
        hidden.includes(i) ? null : (
          <div key={t.title}>
            <a href={'#/scenes/music/' + i} title={'打开 ' + t.title}>
              <Avatar shape="rounded" size={45} src={t.cover} alt="" />
              <span>
                {t.title}
                <small>{t.artist}</small>
              </span>
            </a>
            {likes.includes(i) && <Heart className="song-like" aria-label="已喜欢" fill="currentColor" />}
            <Menu
              trigger={
                <IconButton size="sm" variant="ghost" aria-label={t.title + ' 更多操作'}>
                  <Ellipsis />
                </IconButton>
              }
              items={[
                { key: 'favorite', icon: <Heart />, label: likes.includes(i) ? '取消喜欢' : '加入喜欢' },
                { key: 'copy', icon: <Link />, label: '复制歌曲链接' },
                { key: 'remove', icon: <Trash2 />, label: '移除', divider: true, danger: true },
              ]}
              onAction={(key) => act(key, i)}
            />
          </div>
        ),
      )}
      {hidden.length > 0 && (
        <Button size="sm" variant="ghost" leading={<RotateCcw />} onClick={() => hide([])}>
          恢复列表
        </Button>
      )}
    </div>
  )
}

export function ReadingSample() {
  const [weight, bold] = useState(false)
  const [size, scale] = useState(15)
  const [saved, save] = useState(false)
  return (
    <Surface material="soft" radius="md" className="reading-sample">
      <div>
        <strong>山间手记</strong>
        <IconButton
          aria-label={saved ? '移除摘录' : '保存摘录'}
          aria-pressed={saved}
          size="sm"
          variant="ghost"
          intent={saved ? 'primary' : 'neutral'}
          onClick={() => save(!saved)}
        >
          <Bookmark fill={saved ? 'currentColor' : 'none'} />
        </IconButton>
        <Popover
          side="top"
          aria-label="阅读偏好"
          trigger={
            <IconButton size="sm" variant="elevated" aria-label="调整阅读偏好">
              <Type />
            </IconButton>
          }
        >
          <div className="reading-options">
            <Slider
              min={13}
              max={21}
              step={1}
              label="字号"
              showValue
              value={size}
              onValueChange={scale}
            />
            <Switch label="加粗文字" checked={weight} onCheckedChange={bold} />
          </div>
        </Popover>
      </div>
      <p style={{ fontSize: size, fontWeight: weight ? 650 : 400 }}>
        风从松林里穿过，山影在湖面慢慢展开。
      </p>
      <small>第一章　·　湖畔</small>
    </Surface>
  )
}
