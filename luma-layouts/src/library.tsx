import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowUpRight,
  ChevronRight,
  ChevronLeft,
  SlidersHorizontal,
  LayoutGrid,
  Search,
  RotateCcw,
  Rows3,
  X,
  MousePointer2,
  AudioLines,
  ListFilter,
  Image,
  TextCursorInput,
  PanelBottom,
  Tags,
  User,
  Loader,
  PanelsTopLeft,
  ShoppingBag,
  Star,
  ToggleRight,
  Sliders,
  SquareCheckBig,
  GalleryHorizontal,
  Tag,
  CircleDot,
  Minus,
  AtSign,
  Bell,
  GripHorizontal,
  ChevronDown,
  SquareMenu,
  List,
  Text,
  PanelTop,
  CircleAlert,
  MessageSquare,
  PanelTopOpen,
  PanelBottomOpen,
  Ellipsis,
  MessageSquareText,
  ChevronsUpDown,
  EllipsisVertical,
  Bookmark,
  Layers3,
  SquareDashed,
  MessageCircleQuestionMark,
  CalendarDays,
  Calendar,
  Contact,
  Check,
  SquareCode,
} from 'lucide-react'
import { Switch, useToast, Button } from '../../luma-ui/src/lib'
import { components, categories, matches, findComponent, defaults } from '../../luma-ui/src/site/catalog'
import type { Settings, ComponentId } from '../../luma-ui/src/site/catalog'
import { Sample, sampleBackground } from '../../luma-ui/src/site/Samples'
import { CodeBlock } from '../../luma-ui/src/site/Code'
import { snippet } from '../../luma-ui/src/site/snippets'
import { api } from '../../luma-ui/src/site/api'
import { palette } from '../../luma-ui/src/site/utils'
import { Icon, Brand } from './screen'
import type { Demo, Pin } from './model'
import { pinned } from './model'
type Entry = (typeof components)[number]
const icons = [
  MousePointer2,
  AudioLines,
  ListFilter,
  Image,
  TextCursorInput,
  PanelBottom,
  Tags,
  User,
  Loader,
  PanelsTopLeft,
  ShoppingBag,
  Star,
  ToggleRight,
  Sliders,
  SquareCheckBig,
  GalleryHorizontal,
  Tag,
  CircleDot,
  Minus,
  AtSign,
  Bell,
  GripHorizontal,
  ChevronDown,
  SquareMenu,
  List,
  Text,
  PanelTop,
  CircleAlert,
  MessageSquare,
  PanelTopOpen,
  PanelBottomOpen,
  Ellipsis,
  MessageSquareText,
  ChevronsUpDown,
  EllipsisVertical,
  Bookmark,
  Layers3,
  SquareDashed,
  MessageCircleQuestionMark,
  CalendarDays,
  Calendar,
  Contact,
]
const letters: Partial<Record<ComponentId, string>> = {
  ControlPanel: 'Controls',
  MusicPlayer: 'Music Player',
  ImageCard: 'Image Card',
  TabBar: 'Tab Bar',
  PinInput: 'PIN Input',
  ProductCard: 'Product Card',
  ProfileCard: 'Profile Card',
}
const groupTint = ['#7257ff', '#4c86dd', '#089d84', '#ed7640', '#bb4e9a', '#5366d8']
function IndexRow({ entry, active, choose }: { entry: Entry; active: boolean; choose: () => void }) {
  const Pic = icons[components.indexOf(entry)]
  const tone = groupTint[categories.indexOf(entry.group) - 1]
  return (
    <button className="catalog-row" onClick={choose} aria-pressed={active} data-id={entry.id}>
      <i style={{ '--row-color': tone } as React.CSSProperties}>
        <Pic />
      </i>
      <span>
        <b>{entry.title}</b>
        <small>{letters[entry.id] || entry.id}</small>
      </span>
      <ChevronRight />
    </button>
  )
}
function Card({ entry, choose }: { entry: Entry; choose: () => void }) {
  const bg = sampleBackground(entry.id)
  const media = !!bg || entry.id === 'ImageCard' || entry.id === 'Carousel'
  return (
    <article
      className={'demo-card' + (media ? ' on-photo' : '')}
      data-sample={entry.id}
      style={bg ? { backgroundImage: 'url("' + bg + '")' } : undefined}
    >
      <header>
        <h2>
          <button
            aria-label={entry.title + ' ' + (letters[entry.id] || entry.id) + ' · 查看变体'}
            onClick={choose}
          >
            <span>{entry.title}</span>
            <small>{letters[entry.id] || entry.id}</small>
            <ArrowUpRight className="demo-open" />
          </button>
        </h2>
      </header>
      <div className="demo-stage">
        <div className="demo-fit">
          <Sample id={entry.id} />
        </div>
      </div>
    </article>
  )
}
function Stage({ entry, settings, track = 0 }: { entry: Entry; settings: Settings; track?: number }) {
  const background = sampleBackground(entry.id, settings)
  return (
    <div
      className="live-stage"
      data-photo={!!background}
      data-example={entry.id}
      style={background ? { backgroundImage: 'url("' + background + '")' } : undefined}
    >
      <div>
        <Sample {...{ id: entry.id, settings, initialTrack: track }} />
      </div>
    </div>
  )
}
function Inspector({
  config,
  change,
  style,
  entry,
  close,
  go,
}: Demo & { entry: Entry; close: () => void; go: (n: number) => void }) {
  const tab = config.inspect
  const setTab = (n: number) => change({ component: entry.id, inspect: n })
  const axis = Math.max(
    0,
    entry.controls.findIndex((c) => c.name === config.compare),
  )
  const setAxis = (a: number) => change({ compare: entry.controls[a].name })
  const [tick, bump] = useState(0)
  const ref = useRef<HTMLDivElement>(null)
  const scrollToStart = () => {
    ref.current?.scrollTo({ top: 0 })
    ref.current?.querySelector('.detail-config')?.scrollTo({ top: 0 })
  }
  const id = entry.id
  const settings = config.designs[id] || defaults(entry)
  const save = (s: Settings) => {
    change({ component: id, designs: { ...config.designs, [id]: s } })
  }
  const { toast } = useToast()
  const favorite = config.pins.some((pin) => pinned(pin, { id, settings }))
  const pinIt = () => {
    const value = { id, settings }
    const pins = favorite ? config.pins.filter((pin) => !pinned(pin, value)) : [value, ...config.pins]
    change({ pins, ...(config.scene === 'saved' && favorite ? { component: '' as const } : {}) })
    toast({ intent: 'success', message: favorite ? '已移除收藏' : '已收藏当前变体' })
  }

  const num = entry.controls[axis] || entry.controls[0]
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (!style.dual) heading.current?.focus({ preventScroll: true })
  }, [id, style.dual])
  return (
    <section className="component-detail" aria-label={entry.title + '详情'} data-id={entry.id}>
      <header className="detail-title">
        {!style.dual && (
          <Icon label="返回组件库" onClick={close}>
            <ArrowLeft />
          </Icon>
        )}
        <h1 tabIndex={-1} ref={heading}>
          {entry.title}
          <small>{letters[id] || id}</small>
        </h1>
        <div>
          <Icon label={favorite ? '移除收藏' : '收藏当前变体'} active={favorite} onClick={pinIt}>
            <Bookmark fill={favorite ? 'currentColor' : 'none'} />
          </Icon>
          {style.dual ? (
            <>
              <Icon label="上一个组件" onClick={() => go(-1)}>
                <ChevronLeft />
              </Icon>
              <Icon label="下一个组件" onClick={() => go(1)}>
                <ChevronRight />
              </Icon>
            </>
          ) : (
            <Icon label="下一个组件" onClick={() => go(1)}>
              <ChevronRight />
            </Icon>
          )}
        </div>
      </header>
      <div className="detail-scroll viewport-scroll" ref={ref}>
        <div className="detail-intro">
          <Stage track={config.track} key={tick} entry={entry} settings={settings} />
          <p>{entry.desc}</p>
        </div>
        <div className="detail-config">
          <div className="tab-strip">
            {['变体设置', '对比', '代码', '属性'].map((label, i) => (
              <button key={label} aria-pressed={tab === i} onClick={() => setTab(i)}>
                {i === 2 && <SquareCode />}
                {label}
              </button>
            ))}
          </div>
          {tab === 0 ? (
            <section aria-label="变体设置" className="attributes">
              {entry.controls.map((ctrl) => (
                <div key={ctrl.name} className="attr-group" role="group" aria-label={ctrl.label}>
                  <b>{ctrl.label}</b>
                  {ctrl.values[0].id === 'false' ? (
                    <Switch
                      aria-label={ctrl.label}
                      checked={settings[ctrl.name] === 'true'}
                      onCheckedChange={(v) => save({ ...settings, [ctrl.name]: String(v) })}
                    />
                  ) : (
                    <div className="choice-row">
                      {ctrl.values.map((v) => (
                        <button
                          key={v.id}
                          aria-pressed={settings[ctrl.name] === v.id}
                          onClick={() => save({ ...settings, [ctrl.name]: v.id })}
                        >
                          {v.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              <button
                className="restore"
                onClick={() => {
                  save(defaults(entry))
                  bump((x) => x + 1)
                }}
              >
                <RotateCcw />
                恢复默认
              </button>
            </section>
          ) : tab === 1 ? (
            <div className="side-matrix">
              <div className="choice-row">
                {entry.controls.map((c, i) => (
                  <button key={c.name} aria-pressed={axis === i} onClick={() => setAxis(i)}>
                    {c.label}
                  </button>
                ))}
              </div>
              {num.values.map((v) => {
                const value = { ...settings, [num.name]: v.id }
                const active = settings[num.name] === v.id
                return (
                  <section key={v.id}>
                    <header>
                      {v.label}
                      <button
                        aria-pressed={active}
                        onClick={() => {
                          save(value)
                          setTab(0)
                          scrollToStart()
                        }}
                      >
                        {active ? '当前' : '应用'}
                      </button>
                    </header>
                    <Stage track={config.track} entry={entry} settings={value} />
                  </section>
                )
              })}
            </div>
          ) : tab === 2 ? (
            <CodeBlock code={snippet(id, settings)} label={id + '.tsx'} filename={id + 'Example.tsx'} />
          ) : (
            <dl className="props-list">
              {api[id].map(([name, type, desc]) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd>{type}</dd>
                  <dd>{desc}</dd>
                </div>
              ))}
            </dl>
          )}
          {tab === 0 && style.dual && (
            <div className="first-axis">
              <h2>{entry.controls[0].label}对比</h2>
              {entry.controls[0].values
                .filter((v) => v.id !== settings[entry.controls[0].name])
                .slice(0, 3)
                .map((v) => {
                  const value = { ...settings, [entry.controls[0].name]: v.id }
                  return (
                    <section key={v.id}>
                      <header>
                        {v.label}
                        <button
                          onClick={() => {
                            save(value)
                            scrollToStart()
                          }}
                        >
                          应用
                        </button>
                      </header>
                      <Stage track={config.track} entry={entry} settings={value} />
                    </section>
                  )
                })}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

export function Library({ config, change, style, onTools }: Demo & { onTools: () => void }) {
  const query = config.query
  const search = (value: string) => change({ query: value, component: '', inspect: 0 })
  const [finding, find] = useState(false)
  const [rows, switchView] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const index = useRef<HTMLDivElement>(null)
  const saved = config.scene === 'saved'
  const pins = config.pins.filter((pin) => findComponent(pin.id))
  const filtered = saved
    ? pins.map((pin) => findComponent(pin.id)!)
    : query
      ? matches(query)
      : components.filter((x) => config.category === '全部' || x.group === config.category)
  const item =
    findComponent(config.component) ||
    (!saved && filtered.find((x) => x.id === 'MusicPlayer')) ||
    filtered[0] ||
    components[1]
  const indexed = saved
    ? pins.find(
        (pin) =>
          pin.id === item.id &&
          pinned(pin, { id: item.id, settings: config.designs[item.id] || defaults(item) }),
      ) || pins.find((pin) => pin.id === item.id)
    : undefined
  const selected = style.dual || !!config.component
  const isRows = style.dual || rows || !!query
  const searching = finding || !!query || style.dual || style.tablet
  const merged = config.framed && style.phone
  const open = (id: ComponentId) => change({ component: id, inspect: 0, compare: '', track: 0 })
  const restorePin = (pin: Pin) =>
    change({
      designs: { ...config.designs, [pin.id]: pin.settings },
      component: pin.id,
      inspect: 0,
      compare: '',
    })
  const { toast } = useToast()
  const drop = (pin: Pin) => {
    change({ pins: pins.filter((v) => !pinned(pin, v)), component: '' })
    toast({ message: '已从收藏移除', action: { label: '撤销', onClick: () => change({ pins }) } })
  }

  const back = () => {
    change({ component: '' })
    requestAnimationFrame(() =>
      document
        .querySelector<HTMLButtonElement>(
          '[data-sample="' +
            config.component +
            '"] h2 button,[data-id="' +
            config.component +
            '"].catalog-row',
        )
        ?.focus({ preventScroll: true }),
    )
  }
  const go = (move: number) => {
    if (indexed && pins.length) {
      restorePin(pins[(pins.indexOf(indexed) + move + pins.length) % pins.length])
      return
    }
    const data = saved ? filtered : ranked.length ? ranked : components
    const i = data.indexOf(item)
    open(data[(i + data.length + move) % data.length].id)
  }
  useEffect(() => {
    if (!style.dual) return
    const el = list.current?.querySelector<HTMLElement>('[aria-pressed=true]')
    const box = list.current
    if (el && box) {
      const r = el.getBoundingClientRect(),
        b = box.getBoundingClientRect()
      if (r.top < b.top) box.scrollTop += r.top - b.top - 4
      const end = b.bottom - (style.split ? 95 : 5)
      if (r.bottom > end) box.scrollTop += r.bottom - end + 4
    }
  }, [item.id, style.dual, style.split, config.device.h, config.device.w])
  useEffect(() => {
    list.current?.scrollTo(0, 0)
    const row = index.current
    const selected = row?.querySelector<HTMLElement>('[aria-pressed=true]')
    if (row && selected) {
      const r = selected.getBoundingClientRect(),
        b = row.getBoundingClientRect()
      if (r.left < b.left + 14) row.scrollLeft += r.left - b.left - 14
      if (r.right > b.right - 14) row.scrollLeft += r.right - b.right + 14
    }
  }, [query, config.category])
  useEffect(() => {
    const trigger = () => {
      find(true)
      change({ component: '' })
      requestAnimationFrame(() => input.current?.focus())
    }
    const key = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault()
        trigger()
      }
    }
    window.addEventListener('keydown', key)
    window.addEventListener('luma:search', trigger)
    return () => {
      window.removeEventListener('keydown', key)
      window.removeEventListener('luma:search', trigger)
    }
  }, [])
  useEffect(() => {
    if (!selected || style.dual) return
    list.current?.querySelectorAll('audio').forEach((a) => a.pause())
  }, [selected, style.dual])
  if (saved) {
    const empty = (
      <div className="empty-pins">
        <div className="pin-art">
          <img src={window.__ART__['lake.webp']} alt="" />
          <img src={window.__ART__['cosmos.webp']} alt="" />
          <img src={window.__ART__['alps.webp']} alt="" />
          <i>
            <Bookmark />
          </i>
        </div>
        <h2>收藏喜欢的变体</h2>
        <p>在组件详情里点击书签，保存当前设置。下次可以从这里直接打开。</p>
        <Button
          onClick={() => change({ scene: 'library', component: '', query: '', category: '全部' })}
          trailing={<ArrowUpRight />}
        >
          浏览组件
        </Button>
      </div>
    )
    const restored =
      style.dual && indexed && !config.component
        ? { ...config, designs: { ...config.designs, [item.id]: indexed.settings } }
        : config
    return (
      <div className={'catalog-shell favorite-shell ' + (style.dual ? 'duo' : '')}>
        <main className="catalog pinned-catalog" hidden={selected && !style.dual}>
          <div className="catalog-top">
            <h1>
              我的收藏<span>{pins.length}</span>
            </h1>
            {!style.tablet && (
              <Icon label="快捷设置" onClick={onTools}>
                <SlidersHorizontal />
              </Icon>
            )}
          </div>
          <div ref={list} className="viewport-scroll catalog-content">
            {pins.length === 0 ? (
              !style.dual ? (
                empty
              ) : (
                <div className="saved-placeholder">
                  <Bookmark />
                  <b>还没有收藏</b>
                  <p>收藏的组件和参数将保存在这台设备上。</p>
                </div>
              )
            ) : (
              <div className="pin-list">
                {pins.map((pin, index) => {
                  const e = findComponent(pin.id)!
                  const Pic = icons[components.indexOf(e)]
                  const subtitle = e.controls
                    .map((c) => c.values.find((v) => v.id === pin.settings[c.name])?.label)
                    .filter(Boolean)
                    .slice(0, 4)
                    .join(' · ')
                  return (
                    <div
                      className="saved-row"
                      key={pin.id + JSON.stringify(pin.settings)}
                      data-selected={style.dual && indexed === pin}
                    >
                      <button
                        className="pin-select"
                        onClick={() => restorePin(pin)}
                        aria-pressed={style.dual && indexed === pin}
                      >
                        <i>
                          <Pic />
                        </i>
                        <span>
                          <b>{e.title}</b>
                          <small>{subtitle}</small>
                        </span>
                      </button>
                      <Icon label={'移除第' + (index + 1) + '项收藏'} onClick={() => drop(pin)}>
                        <Bookmark fill="currentColor" />
                      </Icon>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </main>
        {selected &&
          (pins.length ? (
            <Inspector
              key={item.id}
              config={restored}
              style={style}
              change={change}
              entry={item}
              close={back}
              go={go}
            />
          ) : (
            empty
          ))}
      </div>
    )
  }
  const ranked =
    style.phone && !query && config.category === '全部' && !rows
      ? [components[1], components[0], components[3], components[2], ...components.slice(4)]
      : filtered
  const field = (
    <div className="catalog-search">
      <Search />
      <input
        ref={input}
        value={query}
        placeholder="搜索组件"
        aria-label="搜索组件"
        onChange={(e) => search(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && filtered[0]) {
            e.currentTarget.blur()
            open(filtered[0].id)
          }
          if (e.key === 'Escape') {
            e.stopPropagation()
            search('')
            find(false)
          }
        }}
      />
      {(query || finding) && (
        <button
          aria-label="清除搜索"
          onClick={() => {
            search('')
            find(false)
          }}
        >
          <X />
        </button>
      )}
    </div>
  )
  return (
    <div className={'catalog-shell ' + (style.dual ? 'duo' : '') + (selected ? ' has-choice' : '')}>
      <main className="catalog" hidden={selected && !style.dual}>
        <div className="catalog-top">
          {style.tablet || merged ? (
            <h1>
              组件总览<span>{filtered.length}</span>
            </h1>
          ) : (
            <Brand />
          )}
          <div className="catalog-actions">
            {style.tablet && field}
            {!style.dual && style.phone && (
              <Icon
                label="查找组件"
                active={searching}
                onClick={() => {
                  find(!searching)
                  if (searching) search('')
                  else requestAnimationFrame(() => input.current?.focus())
                }}
              >
                <Search />
              </Icon>
            )}
            {style.tablet && (
              <div className="table-swatches">
                {palette.slice(0, 5).map(([color, name]) => (
                  <button
                    aria-pressed={color === config.theme.seed}
                    title={name}
                    aria-label={name}
                    key={color}
                    style={{ background: color, color }}
                    onClick={() => change({ theme: { ...config.theme, seed: color } })}
                  >
                    {config.theme.seed === color && <Check />}
                  </button>
                ))}
              </div>
            )}
            {merged && !searching && (
              <Icon onClick={() => switchView(!rows)} label={rows ? '切换为网格' : '切换为列表'}>
                {rows ? <LayoutGrid /> : <Rows3 />}
              </Icon>
            )}
            {!style.tablet && !merged && (
              <Icon label="快捷设置" onClick={onTools}>
                <SlidersHorizontal />
              </Icon>
            )}
          </div>
        </div>
        {!style.tablet && searching && field}
        {!style.tablet && !searching && !merged && (
          <div className="compact-title">
            <h1>
              组件总览<span>{filtered.length}</span>
            </h1>
            <Icon onClick={() => switchView(!rows)} label={rows ? '切换为网格' : '切换为列表'}>
              {rows ? <LayoutGrid /> : <Rows3 />}
            </Icon>
          </div>
        )}
        <div className="catalog-bar">
          <div className="scroll-row catalog-filters" ref={index} aria-label="筛选组件" role="group">
            {categories.map((g) => (
              <button
                key={g}
                aria-pressed={config.category === g}
                onClick={() => {
                  find(false)
                  change({ query: '', inspect: 0, category: g, component: '' })
                }}
              >
                {g === '全部' && <LayoutGrid />}
                {g}
              </button>
            ))}
          </div>
          {style.tablet && (
            <div className="view-pills">
              <Icon label="网格视图" active={!rows} onClick={() => switchView(false)}>
                <LayoutGrid />
              </Icon>
              <Icon label="列表视图" active={rows} onClick={() => switchView(true)}>
                <Rows3 />
              </Icon>
            </div>
          )}
        </div>
        <div ref={list} className="viewport-scroll catalog-content">
          {filtered.length === 0 ? (
            <div className="no-match">
              <Search />
              <b>没有找到对应组件</b>
              <button onClick={() => search('')}>清除搜索</button>
            </div>
          ) : isRows ? (
            <div className="catalog-list">
              {filtered.map((x) => (
                <IndexRow
                  key={x.id}
                  entry={x}
                  active={style.dual && item === x}
                  choose={() => open(x.id)}
                />
              ))}
            </div>
          ) : (
            <div className="catalog-grid">
              {ranked.map((x) => (
                <Card key={x.id} entry={x} choose={() => open(x.id)} />
              ))}
            </div>
          )}
          <p className="catalog-foot">Luma UI　·　{filtered.length} 组组件</p>
        </div>
      </main>
      {selected && filtered.length === 0 ? (
        <div className="empty-pins">
          <Search />
          <h2>换个关键词试试</h2>
          <Button variant="tonal" onClick={() => search('')}>
            查看组件
          </Button>
        </div>
      ) : (
        selected && (
          <Inspector
            key={item.id}
            config={config}
            style={style}
            change={change}
            entry={item}
            close={back}
            go={go}
          />
        )
      )}
    </div>
  )
}
