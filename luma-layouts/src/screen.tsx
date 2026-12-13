import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { createRoot } from 'react-dom/client'
import {
  BatteryFull,
  Signal,
  Wifi,
  Moon,
  Sun,
  SwatchBook,
  SlidersHorizontal,
  ArrowDownToLine,
  ChevronRight,
} from 'lucide-react'
import { LumaProvider, ToastProvider, Surface } from '../../luma-ui/src/lib'
import { ThemeStudio } from '../../luma-ui/src/site/ThemeStudio'
import { defaults as prefs } from '../../luma-ui/src/site/utils'
import { findComponent } from '../../luma-ui/src/site/catalog'
import { current, metrics, scenes, loadPins, storePins } from './model'
import type { Demo, Config, Change, UserTheme } from './model'
import { Library } from './library'
import { Foundations, Layouts } from './foundations'
import '../../luma-ui/src/lib/defaults.generated.css'
import '../../luma-ui/src/lib/01-base.css'
import '../../luma-ui/src/lib/02-actions.css'
import '../../luma-ui/src/lib/03-input.css'
import '../../luma-ui/src/lib/04-navigation.css'
import '../../luma-ui/src/lib/05-display.css'
import '../../luma-ui/src/lib/06-overlays.css'
import '../../luma-ui/src/lib/07-media.css'
import '../../luma-ui/src/lib/08-patterns.css'
import '../../luma-ui/src/lib/99-accessibility.css'
import '../../luma-ui/src/site/site.css'
import '../../luma-ui/src/site/gallery.css'
import '../../luma-ui/src/site/tools.css'
import './screen.css'
import './library.css'
import './foundations.css'

export function Brand({ mini = false }: { mini?: boolean }) {
  return (
    <strong className="luma">
      <img src={window.__ART__['mark.svg']} alt="" />
      {!mini && <>Luma UI</>}
    </strong>
  )
}
export function Icon({
  label,
  children,
  onClick,
  active,
  className = '',
}: {
  label: string
  children: React.ReactNode
  onClick: () => void
  active?: boolean
  className?: string
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      className={'circle-hit ' + className}
      onClick={onClick}
    >
      {children}
    </button>
  )
}
export const message = (kind: string, data?: unknown) => {
  if (window.__TOOL__) window.parent.postMessage({ luma: 'child', kind, data }, '*')
}

function Navigation({ config, change, style, open }: { open: () => void } & Demo) {
  const rail = style.tablet
  const expanded = style.rail >= 160
  const nav = (
    <nav className={'destinations ' + (expanded ? 'expanded' : '')} aria-label="内容">
      {scenes.map(({ key, name, short, icon: Icon }) => (
        <button
          key={key}
          onClick={() => {
            if (config.scene === key) {
              document
                .querySelectorAll('.viewport-scroll')
                .forEach((n) =>
                  n.scrollTo({ top: 0, behavior: config.theme.still ? 'instant' : 'smooth' }),
                )
              if (key === 'library' || key === 'saved') change({ component: '', inspect: 0, query: '' })
            } else change({ scene: key, component: '', inspect: 0, query: '' })
          }}
          aria-current={config.scene === key ? 'page' : undefined}
          aria-label={name}
        >
          <i>
            <Icon strokeWidth={config.scene === key ? 2.3 : 1.85} />
          </i>
          <span>{expanded ? name : short}</span>
        </button>
      ))}
    </nav>
  )
  if (rail)
    return (
      <aside className={'device-rail ' + (expanded ? 'expanded' : '')}>
        <Brand mini={!expanded} />
        {nav}
        <div className="device-prefs">
          <button aria-label="主题设置" title="主题设置" onClick={open}>
            <SwatchBook />
            {expanded && <span>主题设置</span>}
          </button>
          <button
            aria-label="切换明暗"
            title="切换明暗"
            onClick={() =>
              change({ theme: { ...config.theme, dark: !config.theme.dark, system: false } })
            }
          >
            {config.theme.dark ? <Sun /> : <Moon />}
            {expanded && <span>{config.theme.dark ? '浅色模式' : '深色模式'}</span>}
          </button>
        </div>
      </aside>
    )
  return (
    <div className="mobile-dock">
      <Surface radius="pill" material="liquid" refraction={10} className="dock-inner">
        {nav}
      </Surface>
    </div>
  )
}
function Guide({ style }: { style: Demo['style'] }) {
  return (
    <div className="grid-guide" aria-hidden="true">
      {Array.from({ length: style.dual ? 2 : 1 }, (_, i) => (
        <div key={i}>
          {Array.from({ length: style.columns }, (_, j) => (
            <i key={j} />
          ))}
        </div>
      ))}
    </div>
  )
}
function Status({ part = 'full' }: { part?: string }) {
  return (
    <div className={'device-info ' + part} aria-hidden="true">
      <span>9:41</span>
      <span>
        <Signal />
        <Wifi />
        <BatteryFull />
      </span>
    </div>
  )
}
function PhoneMenu({
  config,
  change,
  close,
  open,
}: {
  config: Config
  change: Change
  close: () => void
  open: () => void
}) {
  const dark = config.theme.dark
  return (
    <div className="quick-settings">
      <button
        onClick={() => {
          change({ theme: { ...config.theme, dark: !dark, system: false } })
          close()
        }}
      >
        {dark ? <Sun /> : <Moon />}
        {dark ? '浅色' : '深色'}模式
        <ChevronRight />
      </button>
      <button
        onClick={() => {
          close()
          open()
        }}
      >
        <SlidersHorizontal />
        主题设置
        <ChevronRight />
      </button>
      {window.__TOOL__ && (
        <button
          onClick={() => {
            close()
            message('save')
          }}
        >
          <ArrowDownToLine />
          保存界面 HTML
          <ChevronRight />
        </button>
      )}
    </div>
  )
}

const read = () => {
  const c = window.__CONFIG__
  if (window.__TOOL__) return c
  const [, , code, music] = location.hash.split('/')
  const match = findComponent(code ?? '')
  return {
    ...c,
    pins: loadPins(c.pins, 'luma.component.pins.v1'),
    actual: true,
    device: current(innerWidth, innerHeight),
    ...(match
      ? {
          scene: 'library' as const,
          component: match.id,
          track: Math.min(2, Math.max(0, Number(music) || 0)),
          query: '',
          category: '全部' as const,
          inspect: 0,
        }
      : {}),
  }
}
function App() {
  const [config, set] = useState<Config>(read)
  const [studio, show] = useState(false)
  const [menu, toggle] = useState(false)
  useEffect(() => {
    if (!window.__TOOL__) storePins(config.pins, 'luma.component.pins.v1')
  }, [config.pins])
  const { theme, device, scene, actual } = config
  const style = metrics(device, scene)
  const change: Change = (patch) => {
    set((s) => ({ ...s, ...patch }))
    message('change', patch)
  }
  const open = () => show(true)
  useEffect(() => {
    const resize = () => {
      if (!window.__TOOL__) set((s) => ({ ...s, device: current(innerWidth, innerHeight) }))
    }
    const receive = (e: MessageEvent) => {
      if (!window.__TOOL__ || e.source !== window.parent || e.data?.luma !== 'studio') return
      if (e.data.kind === 'config') set(e.data.data as Config)
      if (e.data.kind === 'pause') document.querySelectorAll('audio').forEach((el) => el.pause())
    }
    const navigate = (id: string, track = '0') => {
      const match = findComponent(id)
      if (match)
        change({
          scene: 'library',
          component: match.id,
          query: '',
          category: '全部',
          inspect: 0,
          track: Math.min(2, Math.max(0, Number(track) || 0)),
        })
    }
    const hash = () => {
      const href = location.hash.split('/')
      navigate(href[2], href[3])
    }
    const follow = (e: MouseEvent) => {
      const link =
        e.target instanceof Element
          ? e.target.closest<HTMLAnchorElement>('a[href^="#/components/"]')
          : null
      if (!link || e.defaultPrevented) return
      e.preventDefault()
      const dest = link.getAttribute('href')!.split('/')
      navigate(dest[2], dest[3])
    }
    const component = (e: Event) => navigate((e as CustomEvent).detail)
    const listenPlay = (e: Event) => {
      const aud = e.target as HTMLAudioElement
      document.querySelectorAll('audio').forEach((a) => {
        if (a !== aud) a.pause()
      })
      message('play')
    }
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('[role=dialog],[role=menu]')) {
        if (menu) toggle(false)
        else if (config.component) change({ component: '' })
        else message('escape')
      }
    }
    window.addEventListener('message', receive)
    window.addEventListener('resize', resize)
    window.addEventListener('hashchange', hash)
    window.addEventListener('luma:component', component)
    document.addEventListener('click', follow)
    document.addEventListener('play', listenPlay, true)
    window.addEventListener('keydown', key)
    if (!document.documentElement.dataset.ready) {
      document.documentElement.dataset.ready = 'true'
      message('ready')
    }
    return () => {
      window.removeEventListener('message', receive)
      window.removeEventListener('resize', resize)
      window.removeEventListener('hashchange', hash)
      window.removeEventListener('luma:component', component)
      document.removeEventListener('click', follow)
      window.removeEventListener('keydown', key)
      document.removeEventListener('play', listenPlay, true)
    }
  }, [menu, config.component, config.scene])
  useEffect(() => {
    show(false)
    toggle(false)
    document.querySelectorAll('audio').forEach((a) => a.pause())
  }, [scene])
  useEffect(() => {
    if (device.hinge !== undefined)
      document.documentElement.style.setProperty('--hinge', device.hinge + 'px')
    else document.documentElement.style.removeProperty('--hinge')
    document.documentElement.dataset.appearance = theme.dark ? 'dark' : 'light'
    document.documentElement.dataset.layout = style.view
    document.documentElement.dataset.actual = String(actual)
    document.documentElement.dataset.stacked = String(config.stacked)
    document.documentElement.dataset.landscape = String(style.landscape)
    document.documentElement.dataset.framed = String(config.framed)
    document.documentElement.dataset.family = device.family
    document.documentElement.style.colorScheme = theme.dark ? 'dark' : 'light'
  }, [
    theme,
    style.view,
    style.landscape,
    actual,
    device.family,
    device.hinge,
    config.stacked,
    config.framed,
  ])
  useEffect(() => {
    if (window.__TOOL__ || !theme.system) return
    const media = matchMedia('(prefers-color-scheme: dark)')
    const sync = () => set((old) => ({ ...old, theme: { ...old.theme, dark: media.matches } }))
    sync()
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [theme.system])
  const themeProps = {
    ...prefs,
    radius: theme.radius,
    mode: theme.system ? ('system' as const) : theme.dark ? ('dark' as const) : ('light' as const),
    seed: theme.seed,
    contrast: theme.contrast ? ('high' as const) : ('standard' as const),
    transparency: theme.opaque ? ('reduced' as const) : ('auto' as const),
    motion: theme.still ? ('reduced' as const) : ('auto' as const),
  }
  const metricsProps = {
    '--pad-x': style.pad + 'px',
    '--gap': style.space + 'px',
    '--rail': style.rail + 'px',
    '--center': style.gap + 'px',
    '--cols': style.cards,
    '--grid-columns': style.columns,
  } as CSSProperties
  const p: Demo = { config, change, style }
  const hiddenNav = style.phone && !!config.component
  return (
    <LumaProvider
      {...themeProps}
      style={metricsProps}
      className="device-root"
      data-screen={scene}
      data-nav={!hiddenNav}
    >
      <ToastProvider>
        {!actual && <Status />}
        {!hiddenNav && <Navigation {...p} open={open} />}
        <div className="workspace-content">
          {scene === 'layouts' ? (
            <Layouts {...p} />
          ) : scene === 'foundations' ? (
            <Foundations {...p} open={open} />
          ) : (
            <Library {...p} key={scene} onTools={() => toggle(!menu)} />
          )}
        </div>
        {style.dual && <div className="fold-gap" aria-hidden="true" />}
        {!actual && <i className="system-hint" aria-hidden="true" />}
        {config.grid && <Guide style={style} />}
        {menu && (
          <>
            <button className="settings-shield" aria-label="收起快捷设置" onClick={() => toggle(false)} />
            <PhoneMenu {...p} close={() => toggle(false)} open={open} />
          </>
        )}
        {studio && (
          <ThemeStudio
            prefs={themeProps}
            patch={(options) => {
              const t: UserTheme = { ...theme }
              if (options.radius) t.radius = options.radius
              if (options.seed) t.seed = options.seed
              if (options.mode) {
                t.system = options.mode === 'system'
                t.dark = t.system
                  ? matchMedia('(prefers-color-scheme:dark)').matches
                  : options.mode === 'dark'
              }
              if (options.contrast) t.contrast = options.contrast === 'high'
              if (options.transparency) t.opaque = options.transparency === 'reduced'
              if (options.motion) t.still = options.motion === 'reduced'
              change({ theme: t })
            }}
            close={() => show(false)}
          />
        )}
      </ToastProvider>
    </LumaProvider>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
