import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowDownToLine,
  Sun,
  Moon,
  Grid2x2,
  Maximize2,
  Minimize2,
  RotateCw,
  Check,
  ChevronDown,
  Monitor,
  PanelsTopLeft,
  FileCode2,
  ImagePlus,
  Expand,
  X,
  Columns2,
  Rows2,
  Smartphone,
  Scan,
  Braces,
  Undo2,
} from 'lucide-react'
import { createTheme, colorsFromImage } from '../../luma-ui/src/lib/color'
import { palette } from '../../luma-ui/src/site/utils'
import { findComponent } from '../../luma-ui/src/site/catalog'
import {
  baseTheme,
  initial,
  examples,
  families,
  defaults,
  metrics,
  scenes,
  modes,
  current,
  loadPins,
  storePins,
} from './model'
import type { Family, Mode, Size, Device, UserTheme, Product, Config, Change } from './model'
import { demo, saveStudio, storeFile } from './templates'
import './host.css'

function useMeasure(el: React.RefObject<HTMLElement | null>) {
  const [size, update] = useState({ w: innerWidth, h: innerHeight })
  useLayoutEffect(() => {
    const node = el.current!
    const resize = () => update({ w: node.clientWidth, h: node.clientHeight })
    const observer = new ResizeObserver(resize)
    observer.observe(node)
    resize()
    return () => observer.disconnect()
  }, [el])
  return size
}
function Tool({
  children,
  label,
  click,
  active,
  className = '',
}: {
  children: ReactNode
  label: string
  click: () => void
  active?: boolean
  className?: string
}) {
  return (
    <button
      className={'tool ' + className}
      title={label}
      aria-label={label}
      aria-pressed={active}
      onClick={click}
    >
      {children}
    </button>
  )
}
function Frame({
  config,
  update,
  scale,
  send,
}: {
  config: Config
  update: Change
  scale: number
  send: (name: string, source: Window) => void
}) {
  const ref = useRef<HTMLIFrameElement>(null)
  const last = useRef({ config, update, send })
  last.current = { config, update, send }
  const doc = useMemo(() => demo(config, true), [])
  const sync = () =>
    ref.current?.contentWindow?.postMessage(
      { luma: 'studio', kind: 'config', data: last.current.config },
      '*',
    )
  useEffect(sync, [config])
  useEffect(() => {
    const receive = (e: MessageEvent) => {
      const w = ref.current?.contentWindow
      if (!w || e.source !== w || e.data?.luma !== 'child') return
      const { kind, data } = e.data
      if (kind === 'ready') sync()
      else if (kind === 'change') last.current.update(data)
      else last.current.send(kind, w)
    }
    window.addEventListener('message', receive)
    return () => window.removeEventListener('message', receive)
  }, [])
  const { w, h, family } = config.device
  const label =
    families.find((d) => d.key === family)!.name +
    ' · ' +
    scenes.find((s) => s.key === config.scene)!.name
  return (
    <div
      className="device-box"
      data-family={family}
      data-flat={config.actual}
      style={{ width: w * scale, height: h * scale, '--zoom': scale } as CSSProperties}
    >
      <div className="glass-screen">
        <iframe
          width={w}
          height={h}
          ref={ref}
          title={label}
          srcDoc={doc}
          style={{ width: w, height: h, transform: 'scale(' + scale + ')' }}
          onLoad={sync}
        />
      </div>
    </div>
  )
}
const display = (s: Size) => s.w + ' × ' + s.h
const nameFor = (s: Size, f: Family) =>
  f === 'book'
    ? s.axis === 'vertical'
      ? '内屏'
      : s.axis === 'horizontal'
        ? '悬停'
        : '外屏'
    : s.w > s.h
      ? '横屏'
      : '竖屏'
function Selector({
  family,
  size,
  onSize,
  compact = false,
}: {
  family: Family
  size: Size
  onSize: (s: Size) => void
  compact?: boolean
}) {
  const presets = examples[family]
  const value = presets.findIndex((p) => p.w === size.w && p.h === size.h && p.axis === size.axis)
  return (
    <label className={'device-select' + (compact ? ' compact' : '')}>
      <span>
        {size.w}
        <em> × {size.h}</em>
      </span>
      <ChevronDown />
      <select
        aria-label={families.find((f) => f.key === family)?.name + '尺寸'}
        value={value}
        onChange={(e) => {
          if (presets[Number(e.target.value)]) onSize(presets[Number(e.target.value)])
        }}
      >
        {value === -1 && <option value={-1}>自定　{display(size)}</option>}
        {presets.map((s, i) => (
          <option value={i} key={i}>
            {nameFor(s, family)}　{display(s)}
          </option>
        ))}
      </select>
    </label>
  )
}
function Settings({ theme, patch }: { theme: UserTheme; patch: (t: Partial<UserTheme>) => void }) {
  const [picks, setPicks] = useState<string[]>([])
  const [problem, warn] = useState('')
  const [busy, setBusy] = useState(false)
  async function sample(input: string | File) {
    setBusy(true)
    warn('')
    try {
      if (typeof input !== 'string' && input.size > 16 * 1024 * 1024) throw Error()
      const colors = await colorsFromImage(input, 6)
      setPicks(colors)
      patch({ seed: colors[0] })
    } catch {
      warn('请换一张 16 MB 以内的图片')
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <div className="setting-label">
        主题色{' '}
        <label className="paint-input">
          <input
            type="color"
            aria-label="自定义主题色"
            value={theme.seed}
            onChange={(e) => patch({ seed: e.target.value })}
          />
          {theme.seed.toUpperCase()}
        </label>
      </div>
      <div className="paint-row">
        {palette.map(([hex, name]) => (
          <button
            key={hex}
            title={name}
            aria-label={name}
            style={{ background: hex, color: hex }}
            onClick={() => patch({ seed: hex })}
            aria-pressed={theme.seed === hex}
          >
            {theme.seed === hex && <Check />}
          </button>
        ))}
      </div>
      <div className="setting-label">从图片取色</div>
      <div className="wallpapers">
        {[
          ['lake', '暮光湖畔'],
          ['alps', '雪山'],
          ['cosmos', '橙花'],
          ['cove', '海湾'],
        ].map(([id, word]) => (
          <button
            key={id}
            onClick={() => sample(window.__ART__[id + '.webp'])}
            disabled={busy}
            aria-label={'从' + word + '取色'}
          >
            <img src={window.__ART__[id + '.webp']} alt="" />
          </button>
        ))}
        <label title="本地图片">
          <ImagePlus />
          <input
            type="file"
            aria-label="从本地图片取色"
            accept="image/jpeg,image/webp,image/png,image/avif"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) sample(f)
              e.target.value = ''
            }}
          />
        </label>
      </div>
      {busy && <small role="status">正在取色…</small>}
      {problem && <small role="alert">{problem}</small>}
      {picks.length > 0 && (
        <div className="paint-row choices">
          {picks.map((hex) => (
            <button
              key={hex}
              title={hex}
              style={{ background: hex, color: hex }}
              onClick={() => patch({ seed: hex })}
              aria-pressed={theme.seed === hex}
            >
              {theme.seed === hex && <Check />}
            </button>
          ))}
        </div>
      )}
      {(
        [
          ['dark', '深色模式'],
          ['opaque', '降低透明度'],
          ['contrast', '增强对比度'],
          ['still', '减少动效'],
        ] as const
      ).map(([key, name]) => (
        <button
          key={key}
          className="setting-switch"
          role="switch"
          aria-checked={theme[key]}
          onClick={() => patch({ [key]: !theme[key], ...(key === 'dark' ? { system: false } : {}) })}
        >
          {name}
          <i />
        </button>
      ))}
      <button
        className="text-action"
        onClick={() => {
          patch(baseTheme)
          setPicks([])
          warn('')
        }}
      >
        <Undo2 />
        恢复默认主题
      </button>
    </>
  )
}
function Intro({ size, mode, onSize }: { size: Size; mode: Family; onSize: (s: Size) => void }) {
  const [min, max] =
    mode === 'phone'
      ? size.w > size.h
        ? [590, 960]
        : [320, 520]
      : mode === 'book'
        ? size.axis === 'flat'
          ? [320, 480]
          : [640, 980]
        : [640, 1440]
  const set = (w: number) => onSize({ ...size, w: Math.max(min, Math.min(Math.round(w), max)) })
  const [edit, write] = useState(String(size.w))
  useEffect(() => write(String(size.w)), [size.w])
  const finish = () => {
    if (edit && Number.isFinite(Number(edit))) {
      const v = Math.min(max, Math.max(min, Number(edit)))
      set(v)
      write(String(v))
    } else write(String(size.w))
  }
  return (
    <div className="width-bar">
      <span>宽度</span>
      <input
        aria-label="调整预览宽度"
        type="range"
        min={min}
        max={max}
        step="1"
        value={size.w}
        onChange={(e) => set(Number(e.target.value))}
      />
      <b>
        <input
          type="text"
          aria-label="输入宽度"
          inputMode="numeric"
          value={edit}
          onFocus={(e) => e.target.select()}
          onChange={(e) => write(e.target.value.replace(/\D/g, '').slice(0, 4))}
          onBlur={finish}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur()
            else if (e.key === 'Escape') {
              e.stopPropagation()
              write(String(size.w))
            } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
              e.preventDefault()
              set(size.w + (e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 10 : 1))
            }
          }}
        />{' '}
        px
      </b>
    </div>
  )
}
function enterState() {
  const code = location.hash.slice(1).split('/')
  const detail = code[1] === 'components' ? findComponent(code[2]) : undefined
  const scene = scenes.find((s) => s.key === code[1])?.key
  const label = code[2]
  const mode: Mode =
    label === 'actual' || modes.some((m) => m.key === label)
      ? (label as Mode)
      : innerWidth < 1020
        ? 'actual'
        : 'compare'
  return {
    mode,
    ui: {
      ...initial,
      pins: loadPins([], 'luma.adaptive.pins.v1'),
      scene: scene || initial.scene,
      component: detail?.id || initial.component,
      track: detail?.id === 'MusicPlayer' ? Math.min(2, Math.max(0, Number(code[3]) || 0)) : 0,
    },
  }
}
const first = enterState()
function Host() {
  const [ui, setUI] = useState(first.ui)
  const [mode, setMode] = useState<Mode>(first.mode)
  const [sizes, setSize] = useState(defaults)
  const [panel, open] = useState<'theme' | 'download' | null>(null)
  const [zen, focus] = useState(false)
  const [fit, shrink] = useState(true)

  const view = useRef<HTMLDivElement>(null)
  const stage = useMeasure(view)
  const dialog = useRef<HTMLDialogElement>(null)
  const actual = mode === 'actual'
  const compare = mode === 'compare'
  const single = (actual || compare ? 'phone' : mode) as Family
  const s = sizes[single]
  const theme = ui.theme
  const pickTheme = (patch: Partial<UserTheme>) =>
    setUI((old) => ({ ...old, theme: { ...old.theme, ...patch } }))
  const colors = useMemo(
    () =>
      createTheme({
        seed: theme.seed,
        mode: theme.dark ? 'dark' : 'light',
        contrast: theme.contrast ? 'high' : 'standard',
      }).variables,
    [theme],
  )
  const change: Change = (patch) => setUI((old) => ({ ...old, ...patch }))
  const device: Device = actual ? current(stage.w, stage.h) : { ...s, family: single }
  const set = (key: Family, value: Size) => setSize((old) => ({ ...old, [key]: value }))
  const choose = (next: Mode) => {
    setMode(next)
    shrink(true)
    open(null)
  }
  const scene = (id: Product) => {
    change({ scene: id, component: '', inspect: 0, query: '' })
  }
  useEffect(() => storePins(ui.pins, 'luma.adaptive.pins.v1'), [ui.pins])
  useEffect(() => {
    if (!theme.system) return
    const media = matchMedia('(prefers-color-scheme: dark)')
    const sync = () => pickTheme({ dark: media.matches })
    sync()
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [theme.system])
  const downloadApp = () =>
    storeFile(
      'Luma-Components.html',
      demo({ ...ui, actual: true, grid: false, framed: false, stacked: false, device }, false),
    )
  const saveSpec = () => {
    const content = families.map((f) => {
      const d = { ...sizes[f.key], family: f.key }
      return { ...d, layout: metrics(d, ui.scene) }
    })
    storeFile(
      'Luma-layouts.json',
      JSON.stringify(
        {
          unit: 'CSS px',
          scene: ui.scene,
          theme,
          mode,
          material: {
            type: ['solid', 'soft', 'outline', 'elevated', 'frosted', 'liquid'][ui.material],
            blur: ui.blur,
            refraction: ui.strength,
          },
          current: actual
            ? { ...device, layout: metrics(device, ui.scene) }
            : compare
              ? undefined
              : content.find((d) => d.family === single),
          devices: content,
        },
        null,
        2,
      ),
      'application/json',
    )
  }
  const changeFeed = (kind: string, from: Window) => {
    if (kind === 'play')
      document.querySelectorAll('iframe').forEach((f) => {
        if (f.contentWindow !== from) f.contentWindow?.postMessage({ luma: 'studio', kind: 'pause' }, '*')
      })
    if (kind === 'escape') focus(false)
    if (kind === 'save') downloadApp()
  }
  useEffect(() => {
    const d = dialog.current
    if (panel && !d?.open) d?.showModal()
    if (!panel && d?.open) d.close()
  }, [panel])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') focus(false)
    }
    const hash = () => {
      const a = enterState()
      setMode(a.mode)
      change({
        scene: a.ui.scene,
        component: a.ui.component,
        track: a.ui.track,
        query: '',
        category: '全部',
        inspect: 0,
      })
    }
    window.addEventListener('keydown', key)
    window.addEventListener('hashchange', hash)
    return () => {
      window.removeEventListener('keydown', key)
      window.removeEventListener('hashchange', hash)
    }
  }, [])
  useEffect(() => {
    document.documentElement.style.colorScheme = theme.dark ? 'dark' : 'light'
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme.dark ? '#17181c' : '#ffffff')
    document.title = (scenes.find((sc) => sc.key === ui.scene)?.name || '') + ' · Luma 多端布局'
    try {
      history.replaceState(null, '', '#/' + ui.scene + '/' + mode)
    } catch {}
  }, [theme.dark, mode, ui.scene])
  useEffect(() => {
    view.current?.scrollTo(0, 0)
  }, [fit, mode, ui.scene])
  const thin = stage.w < 1020
  const stack = compare && thin
  const both = stage.w >= 1440
  const gap = both ? 36 : stage.w >= 1160 ? 26 : 17
  const gutter = both ? 54 : stage.w >= 1160 ? 34 : 20
  const maxH = Math.max(...Object.values(sizes).map((v) => v.h))
  const maxW = Object.values(sizes).reduce((v, n) => v + n.w, 0)
  const available = stage.w - gutter * 2 - gap * 2 - 38
  const wall = Math.min(1, Math.max(0.26, available / Math.max(maxW, 1)))
  const bezel = Math.ceil(4 * Math.max(5, 8 * wall) + 2 * Math.max(7, 11 * wall))
  const ratio = Math.min(
    1,
    Math.max(0.26, (stage.w - gutter * 2 - gap * 2 - bezel - 3) / maxW),
    Math.max(0.44, (stage.h - (zen ? 123 : 178)) / maxH),
  )
  const render = (f: (typeof families)[number]) => {
    const d: Device = actual ? device : { family: f.key, ...sizes[f.key] }
    const M = metrics(d, ui.scene)
    const z = actual
      ? 1
      : !fit && !compare
        ? 1
        : stack
          ? Math.min(0.96, (stage.w - 48) / d.w, Math.max(0.45, (stage.h - (zen ? 118 : 141)) / d.h))
          : compare
            ? ratio
            : Math.min(
                1,
                (stage.w - (thin ? 54 : 96)) / d.w,
                Math.max(0.24, (stage.h - (zen ? 54 : thin ? 128 : 116)) / d.h),
              )
    const frame = (
      <Frame
        config={{ ...ui, device: d, actual, framed: actual && !zen, stacked: stack }}
        scale={z}
        update={change}
        send={changeFeed}
      />
    )
    if (actual)
      return (
        <div className="live-preview" key="view">
          {frame}
        </div>
      )
    return (
      <section
        className="model"
        key={f.key}
        data-type={f.key}
        data-small={d.w * z < 212}
        data-slim={d.w * z < 157}
        style={{ '--frame-width': d.w * z + 'px', '--frame-height': d.h * z + 'px' } as CSSProperties}
        aria-label={f.name + '预览'}
      >
        {compare && (
          <div className="model-label">
            <button onClick={() => choose(f.key)} className="model-name">
              <f.icon />
              {f.name}
            </button>
            <Selector family={f.key} size={d} onSize={(n) => set(f.key, n)} compact />
            <Tool label={'放大' + f.name} click={() => choose(f.key)}>
              <Maximize2 />
            </Tool>
          </div>
        )}
        {frame}
        {!zen && (
          <div className="model-cap">
            <b>{M.title}</b>
            <span>{M.detail}</span>
            {(!compare || ui.grid) && (
              <span>
                {M.dual ? '2 × ' : ''}
                {M.columns} 栏 · 边距 {M.pad}
                {M.dual ? ' · 中缝 ' + M.gap : ''}
              </span>
            )}
          </div>
        )}
      </section>
    )
  }
  const dimensions =
    single === 'book' ? (
      <div className="axes">
        {(
          [
            { key: 'flat', n: '外屏', icon: Smartphone },
            { key: 'vertical', n: '展开', icon: Columns2 },
            { key: 'horizontal', n: '悬停', icon: Rows2 },
          ] as const
        ).map((a) => (
          <Tool
            key={a.key}
            label={a.n}
            active={s.axis === a.key}
            click={() => set('book', examples.book[a.key === 'flat' ? 1 : a.key === 'vertical' ? 3 : 6])}
          >
            <a.icon />
            <span>{a.n}</span>
          </Tool>
        ))}
      </div>
    ) : (
      <Tool
        label="旋转屏幕"
        click={() => {
          set(single, { w: s.h, h: s.w, axis: 'flat' })
          shrink(true)
        }}
      >
        <RotateCw />
      </Tool>
    )
  const grid = (
    <Tool
      label="布局网格"
      active={ui.grid}
      click={() => {
        change({ grid: !ui.grid })
      }}
    >
      <Grid2x2 />
      <span>布局网格</span>
    </Tool>
  )
  return (
    <div
      className="shell"
      data-still={theme.still}
      data-zen={zen}
      data-mode={mode}
      data-dark={theme.dark}
      style={{ ...colors, '--gutter': gutter + 'px', '--model-gap': gap + 'px' } as CSSProperties}
    >
      {!zen && (
        <>
          <header className="mast">
            <button
              className="identity"
              onClick={() => {
                choose(innerWidth < 1020 ? 'actual' : 'compare')
                scene('library')
              }}
              aria-label="Luma UI 多端布局首页"
            >
              <img src={window.__ART__['mark.svg']} alt="" />
              <b>Luma UI</b>
              <span>多端布局</span>
            </button>
            <nav className="scene-picker" aria-label="功能导航">
              {scenes.map((sc) => (
                <button
                  key={sc.key}
                  onClick={() => scene(sc.key)}
                  aria-current={ui.scene === sc.key ? 'page' : undefined}
                >
                  {sc.name}
                </button>
              ))}
            </nav>
            <div className="mast-tools">
              <Tool label="主题设置" click={() => open('theme')}>
                <i className="color-disc" style={{ background: theme.seed }} />
                <span>主题</span>
              </Tool>
              <Tool
                label={theme.dark ? '切换浅色' : '切换深色'}
                click={() => pickTheme({ dark: !theme.dark, system: false })}
              >
                {theme.dark ? <Sun /> : <Moon />}
              </Tool>
              <button className="download-btn" aria-label="保存与导出" onClick={() => open('download')}>
                <ArrowDownToLine />
                <span>保存</span>
              </button>
            </div>
          </header>
          <div className="options">
            <nav className="mode-group" aria-label="设备选择">
              {modes.map((m) => (
                <button
                  key={m.key}
                  aria-pressed={mode === m.key}
                  onClick={() => {
                    if (mode === m.key)
                      view.current?.scrollTo({
                        top: 0,
                        left: 0,
                        behavior: theme.still ? 'instant' : 'smooth',
                      })
                    choose(m.key)
                  }}
                >
                  <m.icon />
                  <span>{m.name}</span>
                </button>
              ))}
            </nav>
            {!actual && !compare && (
              <div className="presets">
                <Selector family={single} size={s} onSize={(n) => set(single, n)} />
                {dimensions}
                <Intro mode={single} size={s} onSize={(n) => set(single, n)} />
              </div>
            )}
            <div className="show-tools">
              <Tool
                label="本机宽度"
                className="native-width"
                active={actual}
                click={() => choose(actual ? 'compare' : 'actual')}
              >
                <Monitor />
                <span>本机宽度</span>
              </Tool>
              {grid}
              {!actual && !compare && (
                <Tool label={fit ? '原始大小' : '适应画布'} click={() => shrink(!fit)}>
                  <Scan />
                  <span>{fit ? '1:1' : '适应'}</span>
                </Tool>
              )}
              <Tool label="专注预览" click={() => focus(true)}>
                <Expand />
              </Tool>
            </div>
          </div>
        </>
      )}
      <div
        className="studio-view"
        ref={view}
        data-stacked={stack}
        data-scroll={!fit && !actual && !compare}
      >
        <div className="boards">
          {actual ? render(families[0]) : families.filter((f) => compare || f.key === mode).map(render)}
        </div>
      </div>
      {zen && (
        <Tool label="退出专注预览" className="leave-focus" click={() => focus(false)}>
          <Minimize2 />
        </Tool>
      )}
      <dialog
        ref={dialog}
        className="popover"
        aria-label={panel === 'theme' ? '主题设置' : '保存与导出'}
        onCancel={() => open(null)}
        onClick={(e) => {
          if (e.target === dialog.current) open(null)
        }}
      >
        <div className="panel-box">
          <div className="panel-head">
            <h2>{panel === 'theme' ? '主题设置' : '保存与导出'}</h2>
            <Tool label="关闭" click={() => open(null)}>
              <X />
            </Tool>
          </div>
          {panel === 'theme' ? (
            <Settings theme={theme} patch={pickTheme} />
          ) : panel === 'download' ? (
            <>
              <button className="file-btn" onClick={saveStudio}>
                <i>
                  <PanelsTopLeft />
                </i>
                <span>
                  <b>完整多端布局</b>
                  <small>HTML · 三端对比、尺寸切换与布局规范</small>
                </span>
                <ArrowDownToLine />
              </button>
              <button className="file-btn" onClick={downloadApp}>
                <i>
                  <FileCode2 />
                </i>
                <span>
                  <b>自适应组件库</b>
                  <small>HTML · 保留当前配置，隐藏预览工具栏</small>
                </span>
                <ArrowDownToLine />
              </button>
              <button className="file-btn" onClick={saveSpec}>
                <i>
                  <Braces />
                </i>
                <span>
                  <b>布局参数</b>
                  <small>JSON · 当前宽度、网格、间距和主题</small>
                </span>
                <ArrowDownToLine />
              </button>
            </>
          ) : null}
        </div>
      </dialog>
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<Host />)
