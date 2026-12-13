import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  BatteryFull,
  CalendarDays,
  Check,
  ChevronRight,
  CircleCheck,
  Download,
  Heart,
  ListMusic,
  MapPin,
  MapPinned,
  RotateCcw,
  Search,
  Share,
  ShoppingBag,
  Signal,
  Star,
  Trash2,
  UsersRound,
  Wifi,
} from 'lucide-react'
import {
  Avatar,
  AvatarGroup,
  Badge,
  Button,
  Carousel,
  Chip,
  DatePicker,
  Dialog,
  DialogClose,
  EmptyState,
  IconButton,
  ListItem,
  MusicPlayer,
  SearchBar,
  Segmented,
  Sheet,
  Stepper,
  Surface,
  Tag,
  localDate,
  useToast,
  useLuma,
  Spinner,
} from '../lib'
import { art, portraits, tracks } from './assets'
import { copyText, openComponent, artPath, downloadFile } from './utils'
import type { ThemeControl } from './utils'
import { PageTitle } from './Foundations'
import { findComponent } from './catalog'
import type { ComponentId } from './catalog'

const examples = [
  { id: 'travel', title: '旅行探索', parts: ['Carousel', 'DatePicker', 'Stepper'] },
  { id: 'music', title: '音乐播放', parts: ['MusicPlayer', 'Sheet', 'ListItem'] },
  { id: 'shop', title: '商品详情', parts: ['Chip', 'Badge', 'Stepper'] },
] as const
const toExample = () => examples.find((e) => location.hash.split('/')[2] === e.id)?.id ?? 'travel'
type ExampleId = (typeof examples)[number]['id']

function Phone({
  children,
  label,
  dark = false,
}: {
  children: ReactNode
  label: string
  dark?: boolean
}) {
  return (
    <div className="device" data-dark={dark} role="group" aria-label={label + '体验'}>
      <div className="device-status" aria-hidden="true">
        <b>9:41</b>
        <span />
        <span>
          <Signal />
          <Wifi />
          <BatteryFull />
        </span>
      </div>
      {children}
      <i className="home-line" aria-hidden />
    </div>
  )
}

export function Scenes(props: ThemeControl & { onTheme: () => void }) {
  const theme = useLuma()
  const { toast } = useToast()
  const [exporting, save] = useState<ExampleId>()
  const template = async (id: ExampleId) => {
    if (exporting) return
    save(id)
    try {
      const { sceneDrawing } = await import('./designKit')
      const { filename, svg } = await sceneDrawing(theme, artPath('luma-design-kit.zip'), id)
      downloadFile(filename, svg, 'image/svg+xml;charset=utf-8')
    } catch {
      toast({ intent: 'danger', message: '模板暂时无法加载，请稍后重试' })
    } finally {
      save(undefined)
    }
  }
  const [page, select] = useState<ExampleId>(toExample)
  const [version, set] = useState([0, 0, 0])
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const handle = () => select(toExample())
    window.addEventListener('hashchange', handle)
    return () => window.removeEventListener('hashchange', handle)
  }, [])
  useEffect(() => {
    const media = window.matchMedia('(max-width: 1020px)')
    const pause = () => {
      if (media.matches && page !== 'music') ref.current?.querySelector('audio')?.pause()
    }
    pause()
    media.addEventListener('change', pause)
    return () => media.removeEventListener('change', pause)
  }, [page])
  return (
    <main id="content" className="page-wrap subpage scenes">
      <PageTitle title="场景示例" {...props} />
      <Segmented<ExampleId>
        aria-label="切换场景"
        className="mobile-scenarios"
        value={page}
        options={examples.map((ex) => ({ value: ex.id, label: ex.title }))}
        onValueChange={(id) => {
          select(id)
          history.replaceState(null, '', '#/scenes/' + id)
        }}
      />
      <div className="examples-grid" ref={ref}>
        {examples.map((info, i) => (
          <section key={info.id} data-current={page === info.id}>
            <div className="scenario-head">
              <h2>{info.title}</h2>
              <button
                type="button"
                aria-label={'下载' + info.title + '模板'}
                title="下载当前配色的 SVG 模板"
                disabled={!!exporting}
                aria-busy={exporting === info.id}
                onClick={() => template(info.id)}
              >
                {exporting === info.id ? <Spinner /> : <Download />}模板
              </button>
              <button
                aria-label={'重置' + info.title}
                onClick={() => set(version.map((v, j) => (j === i ? v + 1 : v)))}
              >
                <RotateCcw />
                重置
              </button>
            </div>
            <div key={version[i]} className="demo-phone-container">
              {i === 0 ? <Explorer /> : i === 1 ? <NowPlaying /> : <Shop />}
            </div>
            <div className="parts">
              {info.parts.map((part: ComponentId) => (
                <button type="button" key={part} onClick={() => openComponent(part)}>
                  {findComponent(part)?.title}
                  <ArrowUpRight />
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
      <p className="demo-disclaimer">场景数据仅用于本地演示。行程和模拟订单不会提交到任何服务。</p>
    </main>
  )
}

const destinations = [
  {
    photo: art.alps,
    place: '瑞士 · 采尔马特',
    title: '阿尔卑斯山',
    detail: '坐清晨的登山列车，在湖畔等一场雪峰倒影，沿着草甸小径走回村庄。',
    rate: '4.9',
    price: 1280,
  },
  {
    photo: art.cove,
    place: '希腊 · 伊奥尼亚海',
    title: '蔚蓝海岸',
    detail: '从小港口乘船出发，越过白色石灰岩峭壁，去松林背后的海湾游泳。',
    rate: '4.8',
    price: 990,
  },
  {
    photo: art.lake,
    place: '日本 · 山梨',
    title: '暮色湖畔',
    detail: '傍晚从湖边骑行，等橙红色的云层映上水面，再回到山间的温泉小屋。',
    rate: '4.9',
    price: 850,
  },
]
function money(n: number) {
  return '¥' + n.toLocaleString('zh-CN')
}
function Explorer() {
  const [slide, pick] = useState(0)
  const [liked, like] = useState<number[]>([])
  const [dialog, show] = useState<'search' | 'plan' | 'saved' | null>(null)
  const [query, type] = useState('')
  const [count, setCount] = useState(2)
  const [date, setDate] = useState(localDate(new Date(Date.now() + 7 * 86400000)))
  const [trips, save] = useState<{ date: string; count: number; index: number }[]>([])
  const dest = destinations[slide]
  const included = liked.includes(slide)
  const isSaved = trips.some((t) => t.date === date && t.count === count && t.index === slide)
  const available = destinations.filter((d) => (d.place + d.title).includes(query.trim()))
  const { toast } = useToast()
  const go = (i: number) => {
    pick(i)
    type('')
    show(null)
  }
  const add = () => {
    save((old) => [...old.filter((t) => t.index !== slide), { date, count, index: slide }])
    show('saved')
  }
  const toggle = (index: number) => {
    const saved = liked.includes(index)
    like(saved ? liked.filter((i) => i !== index) : [...liked, index])
    toast(saved ? '已取消收藏' : '已收藏目的地')
  }
  return (
    <Phone label="旅行" dark>
      <div className="trip-hero">
        <Carousel
          value={slide}
          onValueChange={pick}
          controls="dots"
          slides={destinations.map((d) => ({ src: d.photo, alt: d.title }))}
        />
        <div className="mobile-title">
          <h3>探索</h3>
          <div />
          <IconButton aria-label="查找目的地" variant="liquid" size="sm" onClick={() => show('search')}>
            <Search />
          </IconButton>
          <IconButton aria-label="我的行程" variant="liquid" size="sm" onClick={() => show('saved')}>
            <MapPinned />
          </IconButton>
        </div>
      </div>
      <div className="trip-copy">
        <div className="trip-title">
          <div>
            <p>
              <MapPin />
              {dest.place}
            </p>
            <h3>{dest.title}</h3>
          </div>
          <IconButton
            className="like-place"
            aria-label="收藏目的地"
            aria-pressed={included}
            onClick={() => toggle(slide)}
          >
            <Heart fill={included ? 'currentColor' : 'none'} />
          </IconButton>
        </div>
        <div className="trip-rating">
          <Star fill="currentColor" />
          <b>{dest.rate}</b>
          <span /> <AvatarGroup items={portraits.slice(0, 3)} size={24} />
          <small>2,680 人想去</small>
        </div>
        <p className="travel-description">{dest.detail}</p>
        <div className="trip-choice">
          <DatePicker
            value={date}
            min={localDate()}
            aria-label="出发日期"
            variant="filled"
            onValueChange={setDate}
          />
          <Stepper
            aria-label="同行人数"
            value={count}
            onValueChange={setCount}
            max={8}
            min={1}
            size="sm"
          />
        </div>
      </div>
      <div className="trip-bottom">
        <div>
          <b>{money(dest.price)}</b>
          <span> / 人</span>
        </div>
        <Button
          onClick={() => show(isSaved ? 'saved' : 'plan')}
          trailing={isSaved ? <Check /> : <ArrowRight />}
        >
          {isSaved ? '查看行程' : '加入行程'}
        </Button>
      </div>
      <Sheet
        title="探索目的地"
        open={dialog === 'search'}
        onOpenChange={(v) => {
          if (!v) show(null)
        }}
      >
        <SearchBar
          value={query}
          onValueChange={type}
          aria-label="搜索目的地"
          placeholder="输入国家、城市或景点"
          onSearch={() => {
            if (available.length) go(destinations.indexOf(available[0]))
          }}
        />
        <div className="picker-items">
          {available.map((d) => (
            <ListItem
              key={d.title}
              title={d.title}
              description={d.place + (liked.includes(destinations.indexOf(d)) ? ' · 已收藏' : '')}
              leading={<Avatar src={d.photo} alt="" shape="rounded" />}
              onClick={() => go(destinations.indexOf(d))}
            />
          ))}
          {!available.length && (
            <EmptyState
              size="sm"
              icon={<Search />}
              title="没有匹配的目的地"
              action={
                <Button variant="tonal" size="sm" onClick={() => type('')}>
                  查看全部
                </Button>
              }
            />
          )}
        </div>
      </Sheet>
      <Sheet
        title="确认行程"
        open={dialog === 'plan'}
        onOpenChange={(v) => {
          if (!v) show(null)
        }}
        footer={
          <Button block onClick={add}>
            保存行程
          </Button>
        }
      >
        <div className="trip-review">
          <strong>{dest.title}</strong>
          <div>
            <CalendarDays />
            出发日期<span>{date}</span>
          </div>
          <div>
            <UsersRound />
            同行人数<span>{count} 人</span>
          </div>
          <div>
            <MapPin />
            预计总价<span>{money(count * dest.price)}</span>
          </div>
        </div>
      </Sheet>
      <Sheet
        title="我的行程"
        open={dialog === 'saved'}
        onOpenChange={(v) => {
          if (!v) show(null)
        }}
      >
        {!trips.length && (
          <EmptyState
            icon={<MapPinned />}
            title="暂无行程"
            description="选择喜欢的目的地，加入你的第一段行程。"
            action={
              <Button variant="tonal" onClick={() => show(null)}>
                去探索
              </Button>
            }
          />
        )}
        {trips.map((t) => (
          <div key={t.index} className="saved-trip">
            <ListItem
              title={destinations[t.index].title}
              description={t.date + ' · ' + t.count + ' 人'}
              arrow={false}
              leading={<Avatar src={destinations[t.index].photo} alt="" shape="rounded" />}
              onClick={() => {
                go(t.index)
                setDate(t.date)
                setCount(t.count)
              }}
            />
            <IconButton
              aria-label="移除行程"
              variant="ghost"
              onClick={() => save(trips.filter((item) => item !== t))}
            >
              <Trash2 />
            </IconButton>
          </div>
        ))}
      </Sheet>
    </Phone>
  )
}

function NowPlaying() {
  const readTrack = () =>
    location.hash.split('/')[2] === 'music'
      ? Math.max(
          0,
          Math.min(tracks.length - 1, Number.parseInt(location.hash.split('/')[3] ?? '0', 10) || 0),
        )
      : 0
  const [track, select] = useState(readTrack)
  const [favorite, mark] = useState<readonly string[]>([])
  const [open, show] = useState(false)
  const [playing, set] = useState(false)
  const { toast } = useToast()
  const next = (track + 1) % tracks.length
  const share = async () => {
    const url = location.href.split('#')[0] + '#/scenes/music/' + track
    const done = await copyText(url)
    toast(done ? '歌曲链接已复制' : { message: '当前环境不支持复制', intent: 'info' })
  }
  return (
    <Phone label="音乐" dark>
      <div
        className="music-screen"
        data-track={track}
        style={{ backgroundImage: 'url(' + [art.lake, art.cove, art.cosmos][track] + ')' }}
      >
        <div className="music-content">
          <div className="mobile-title">
            <IconButton size="sm" aria-label="打开播放列表" variant="ghost" onClick={() => show(true)}>
              <ListMusic />
            </IconButton>
            <strong>{playing ? '正在播放' : '随身听'}</strong>
            <IconButton size="sm" aria-label="分享歌曲" variant="ghost" onClick={share}>
              <Share />
            </IconButton>
          </div>
          <MusicPlayer
            variant="immersive"
            value={track}
            onValueChange={select}
            tracks={tracks}
            favorites={favorite}
            onFavoritesChange={mark}
            onPlayingChange={set}
          />
          <Surface refraction={8} tone="dark" className="music-next" material="liquid" radius="lg">
            <button type="button" onClick={() => select(next)}>
              <Avatar shape="rounded" size={42} src={tracks[next].cover} alt="" />
              <span>
                <small>接下来</small>
                <strong>{tracks[next].title}</strong>
              </span>
              <ChevronRight />
            </button>
          </Surface>
        </div>
        <Sheet
          title="播放列表"
          open={open}
          onOpenChange={show}
          description={'共 ' + tracks.length + ' 首 · 已喜欢 ' + favorite.length + ' 首'}
        >
          {tracks.map((t, i) => (
            <ListItem
              key={t.src}
              leading={<Avatar size={52} shape="rounded" src={t.cover} alt="" />}
              title={t.title}
              description={t.artist}
              onClick={() => {
                select(i)
                show(false)
              }}
              trailing={
                <span className="current-song">
                  {favorite.includes(t.src) && <Heart fill="currentColor" />}
                  {i === track && <Check />}
                </span>
              }
              arrow={false}
            />
          ))}
        </Sheet>
      </div>
    </Phone>
  )
}

const products = [
  { label: '标准版', price: 899, extra: '耳机、充电线和收纳袋' },
  { label: '旅行套装', price: 999, extra: '加赠硬壳旅行盒和音频线' },
  { label: '礼盒装', price: 1099, extra: '含备用耳垫、旅行盒和礼品包装' },
]
type BasketLine = { product: number; amount: number }
function ShoppingRows({
  items,
  update,
}: {
  items: BasketLine[]
  update?: (index: number, amount: number) => void
}) {
  return (
    <div className="bag-rows">
      {items.map((item) => {
        const p = products[item.product]
        return (
          <div key={item.product}>
            <Avatar src={art.headphones} alt="Halo 头戴耳机" size={62} shape="rounded" />
            <div>
              <strong>Halo · {p.label}</strong>
              <span>{money(p.price * item.amount)}</span>
            </div>
            {update ? (
              <>
                <Stepper
                  variant="outline"
                  aria-label={p.label + '数量'}
                  max={9}
                  size="sm"
                  value={item.amount}
                  onValueChange={(v) => update(item.product, v)}
                />
                <IconButton
                  variant="ghost"
                  intent="neutral"
                  size="sm"
                  aria-label={'移除' + p.label}
                  onClick={() => update(item.product, 0)}
                >
                  <Trash2 />
                </IconButton>
              </>
            ) : (
              <span>× {item.amount}</span>
            )}
          </div>
        )
      })}
    </div>
  )
}
function Shop() {
  const [sku, pick] = useState(0),
    [count, set] = useState(1)
  const [saved, save] = useState(false)
  const [bag, put] = useState<BasketLine[]>([])
  const [dialog, show] = useState<'bag' | 'checkout' | 'paid' | null>(null)
  const [fromCart, source] = useState(false)
  const { toast } = useToast()
  const product = products[sku],
    amount = bag.reduce((sum, item) => sum + item.amount, 0)
  const checkout = fromCart ? bag : [{ product: sku, amount: count }]
  const total = (items: BasketLine[]) =>
    money(items.reduce((sum, item) => sum + item.amount * products[item.product].price, 0))
  const add = () => {
    const row = bag.find((item) => item.product === sku)
    const qty = (row?.amount ?? 0) + count
    if (qty > 9) {
      toast({ message: '每种规格最多选 9 件', intent: 'warning' })
      return
    }
    if (row) put((old) => old.map((item) => (item.product === sku ? { ...item, amount: qty } : item)))
    else put((old) => [...old, { product: sku, amount: count }])
    toast({ message: '已加入购物袋', action: { label: '查看', onClick: () => show('bag') } })
  }
  const update = (index: number, amount: number) =>
    put((old) =>
      amount
        ? old.map((item) => (item.product === index ? { ...item, amount } : item))
        : old.filter((item) => item.product !== index),
    )
  return (
    <Phone label="购物">
      <div className="product-hero">
        <img src={art.headphones} alt="云雾白头戴式耳机" />
        <div className="mobile-title">
          <h3>好物</h3>
          <div />
          <IconButton
            aria-label="收藏耳机"
            aria-pressed={saved}
            variant="elevated"
            size="sm"
            onClick={() => {
              save(!saved)
              toast(saved ? '已取消收藏' : '已收藏耳机')
            }}
          >
            <Heart fill={saved ? 'currentColor' : 'none'} />
          </IconButton>
          <Badge count={amount}>
            <IconButton variant="elevated" size="sm" aria-label="打开购物袋" onClick={() => show('bag')}>
              <ShoppingBag />
            </IconButton>
          </Badge>
        </div>
      </div>
      <div className="product-copy">
        <div className="price-line">
          <b>{money(product.price)}</b>
          <s>{money(product.price + 300)}</s>
          <Tag size="sm" intent="danger">
            限时直降
          </Tag>
        </div>
        <h3>Halo 无线头戴耳机</h3>
        <p>云雾白 · 主动降噪 · 40 小时续航</p>
        <div className="spec-options" role="group" aria-label="选择规格">
          {products.map((option, i) => (
            <Chip
              checked={sku === i}
              size="sm"
              variant="outline"
              key={option.label}
              onCheckedChange={() => pick(i)}
            >
              {option.label}
            </Chip>
          ))}
        </div>
        <div className="purchase-qty">
          <div>
            <strong>数量</strong>
            <small>{product.extra}</small>
          </div>
          <Stepper min={1} max={9} value={count} onValueChange={set} aria-label="购买数量" size="sm" />
        </div>
      </div>
      <div className="buy-buttons">
        <Button variant="tonal" onClick={add}>
          加入购物袋
        </Button>
        <Button
          onClick={() => {
            source(false)
            show('checkout')
          }}
        >
          立即购买
        </Button>
      </div>
      <Sheet
        title={'购物袋 · ' + amount}
        open={dialog === 'bag'}
        onOpenChange={(v) => {
          if (!v) show(null)
        }}
        footer={
          bag.length ? (
            <Button
              block
              onClick={() => {
                source(true)
                show('checkout')
              }}
            >
              去结算 · {total(bag)}
            </Button>
          ) : null
        }
      >
        {bag.length ? (
          <ShoppingRows items={bag} update={update} />
        ) : (
          <EmptyState
            title="购物袋还是空的"
            icon={<ShoppingBag />}
            action={
              <Button variant="tonal" onClick={() => show(null)}>
                继续逛逛
              </Button>
            }
          />
        )}
      </Sheet>
      <Sheet
        title="确认订单"
        description="仅演示结算流程，不会实际下单或扣款。"
        open={dialog === 'checkout'}
        onOpenChange={(v) => {
          if (!v) show(null)
        }}
        footer={
          <>
            <Button variant="tonal" intent="neutral" onClick={() => show(fromCart ? 'bag' : null)}>
              返回
            </Button>
            <Button
              onClick={() => {
                if (fromCart) put([])
                show('paid')
              }}
            >
              提交模拟订单
            </Button>
          </>
        }
      >
        <ShoppingRows items={checkout} />
        <div className="order-total">
          合计<strong>{total(checkout)}</strong>
        </div>
      </Sheet>
      <Dialog
        title="模拟订单已完成"
        size="sm"
        open={dialog === 'paid'}
        onOpenChange={(v) => {
          if (!v) show(null)
        }}
      >
        <EmptyState
          icon={<CircleCheck />}
          title="谢谢体验"
          description="未发生实际交易"
          action={
            <DialogClose asChild>
              <Button variant="tonal">继续逛逛</Button>
            </DialogClose>
          }
        />
      </Dialog>
    </Phone>
  )
}
