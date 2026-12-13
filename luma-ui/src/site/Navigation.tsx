import { useEffect, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpRight,
  Check,
  ChevronRight,
  BookOpen,
  Archive,
  Command,
  CornerDownLeft,
  FileCode2,
  FileJson,
  Layers3,
  Images,
  Palette,
  Menu as MenuIcon,
  Moon,
  Package,
  Search,
  Sun,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import {
  Dialog,
  IconButton,
  Menu,
  EmptyState,
  designTokens,
  useLuma,
  useToast,
  defaultSeed,
  themeCSS,
} from '../lib'
import type { ReactNode } from 'react'
import { artPath, downloadFile, openComponent, routes } from './utils'
import type { Route, ThemeControl } from './utils'
import { matches, components } from './catalog'
import logo from '../mark.svg?inline'

export function Brand() {
  return (
    <a className="brand" href="#/components" aria-label="Luma UI 组件库">
      <img alt="" src={logo} />
      <span>Luma UI</span>
    </a>
  )
}

export function SiteHeader({
  page,
  theme,
  search,
  download,
  patch,
}: ThemeControl & { page: Route; theme: () => void; search: () => void; download: () => void }) {
  const { mode } = useLuma()
  return (
    <header className="navbar">
      <div className="page-wrap navbar-inner">
        <Brand />
        <nav aria-label="主要页面">
          {routes.map(([route, label]) => (
            <a
              key={route}
              href={'#/' + route}
              aria-current={page === route ? 'page' : undefined}
              onClick={() => {
                if (page === route) window.scrollTo(0, 0)
              }}
            >
              {label}
            </a>
          ))}
        </nav>
        <div className="nav-tools">
          <button
            className="search-trigger"
            type="button"
            aria-label="搜索组件"
            aria-keyshortcuts="Control+k Meta+k"
            onClick={search}
          >
            <Search />
            <span>搜索组件</span>
            <kbd aria-hidden="true">
              <Command />
              <svg
                aria-hidden
                viewBox="0 0 12 14"
                fill="none"
                stroke="currentColor"
                style={{ width: 9, height: 11, strokeWidth: 2 }}
              >
                <path d="M2 1v12M10 1 2 9M5 6l5.5 7" />
              </svg>
            </kbd>
          </button>
          <span className="short-rule" />
          <IconButton
            variant="ghost"
            className="mode-toggle"
            aria-label={mode === 'light' ? '切换深色模式' : '切换浅色模式'}
            onClick={() => patch({ mode: mode === 'light' ? 'dark' : 'light' })}
          >
            {mode === 'light' ? <Moon /> : <Sun />}
          </IconButton>
          {page === 'guide' && (
            <IconButton className="nav-theme" variant="ghost" aria-label="主题设置" onClick={theme}>
              <SlidersHorizontal />
            </IconButton>
          )}
          <button
            type="button"
            aria-label="下载资源"
            onClick={download}
            className="nav-download lu-press"
          >
            <ArrowDownToLine />
            <span>下载</span>
          </button>
          <div className="nav-small">
            <Menu
              align="end"
              trigger={
                <IconButton aria-label="打开导航" variant="ghost">
                  <MenuIcon />
                </IconButton>
              }
              items={[
                ...routes.map(([route, label]) => ({
                  key: route,
                  label,
                  icon: route === page ? <Check /> : undefined,
                  onSelect: () => {
                    location.hash = '/' + route
                  },
                })),
                {
                  key: 'theme',
                  label: '主题设置',
                  icon: <SlidersHorizontal />,
                  divider: true,
                  onSelect: theme,
                },
                { key: 'download', label: '下载资源', icon: <ArrowDownToLine />, onSelect: download },
              ]}
            />
          </div>
        </div>
      </div>
    </header>
  )
}

export function SearchDialog({ close }: { close: () => void }) {
  const [query, setQuery] = useState(''),
    [index, setIndex] = useState(0)
  const list = query.trim() ? matches(query) : components
  const selected = list[index]
  const results = useRef<HTMLDivElement>(null)
  useEffect(() => {
    results.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' })
  }, [index, query])
  const go = (id: string) => {
    close()
    window.requestAnimationFrame(() => openComponent(id))
  }
  return (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v) close()
      }}
      title="搜索组件"
      showClose={false}
      className="finder"
    >
      <div className="finder-box">
        <Search />
        <input
          type="text"
          aria-label="输入组件名称"
          placeholder="搜索组件、功能或英文名"
          autoFocus
          role="combobox"
          aria-autocomplete="list"
          aria-expanded
          aria-controls="finder-list"
          aria-activedescendant={selected ? 'result-' + selected.id : undefined}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setIndex(0)
          }}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing || !list.length) return
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              setIndex((index + list.length + (e.key === 'ArrowDown' ? 1 : -1)) % list.length)
              e.preventDefault()
            }
            if (e.key === 'Enter' && selected) {
              e.preventDefault()
              go(selected.id)
            }
          }}
        />
        <button type="button" aria-label="关闭搜索" onClick={close}>
          <X />
        </button>
      </div>
      <div className="finder-meta">{query.trim() ? '匹配到 ' + list.length + ' 个组件' : '全部组件'}</div>
      <div className="finder-results" role="listbox" aria-label="匹配组件" id="finder-list" ref={results}>
        {list.map((item, i) => (
          <button
            type="button"
            key={item.id}
            id={'result-' + item.id}
            tabIndex={-1}
            role="option"
            aria-selected={i === index}
            onPointerMove={() => {
              if (i !== index) setIndex(i)
            }}
            onClick={() => go(item.id)}
          >
            <span>{item.title}</span>
            <small>{item.id}</small>
            <span>{item.group}</span>
            <ArrowUpRight />
          </button>
        ))}
      </div>
      {!list.length && (
        <EmptyState
          title="没有找到相关组件"
          icon={<Search />}
          description="试试输入「按钮」「导航」或 Button"
          size="sm"
        />
      )}
      <div className="finder-bottom">
        <span>
          <ArrowUp />
          <ArrowDown /> 选择
        </span>
        <span>
          <CornerDownLeft /> 打开
        </span>
        <span>Esc 关闭</span>
      </div>
    </Dialog>
  )
}

export function DownloadDialog({ close }: { close: () => void }) {
  const theme = useLuma()
  const { toast } = useToast()
  const [packing, setPacking] = useState(false)
  const hasRelease = document.documentElement.hasAttribute('data-luma-release')
  const custom =
    theme.seed !== defaultSeed ||
    theme.radius !== 'regular' ||
    theme.contrast !== 'standard' ||
    theme.motion !== 'auto' ||
    theme.transparency !== 'auto'
  const packageTheme = async () => {
    if (packing) return
    setPacking(true)
    try {
      const { themedDesignKit } = await import('./designKit')
      const archive = await themedDesignKit(theme, artPath('luma-design-kit.zip'))
      downloadFile('luma-kit-' + theme.seed.slice(1) + '.zip', archive)
    } catch {
      toast({ intent: 'danger', message: '未能生成主题包，请重试或下载默认设计资源' })
    } finally {
      setPacking(false)
    }
  }
  const tokenFile = () => {
    const tokens = designTokens(theme)
    downloadFile('luma-tokens.json', JSON.stringify(tokens, null, 2), 'application/json')
  }
  const row = (icon: ReactNode, title: string, desc: string) => (
    <>
      <span>{icon}</span>
      <div>
        <strong>{title}</strong>
        <small>{desc}</small>
      </div>
      <ArrowDownToLine />
    </>
  )
  return (
    <Dialog
      title="下载资源"
      open
      onOpenChange={(v) => {
        if (!v) close()
      }}
      className="downloads"
    >
      {custom && (
        <button type="button" onClick={packageTheme} disabled={packing} aria-busy={packing}>
          {row(
            <Palette />,
            packing ? '正在生成设计包…' : '用当前主题导出设计包',
            theme.seed.toUpperCase() + ' · 明暗 SVG、Figma 变量与设计令牌',
          )}
        </button>
      )}
      {hasRelease && (
        <a download="Luma-UI.zip" href={artPath('Luma-UI.zip')}>
          {row(<Archive />, '完整交付包', '默认主题 · 离线组件库、设计手册、素材与源码')}
        </a>
      )}
      {hasRelease && (
        <a download="Luma-UI.pdf" href={artPath('Luma-UI.pdf')}>
          {row(<BookOpen />, '设计手册', 'PDF · 13 页设计规范、移动场景与组件索引')}
        </a>
      )}
      <a download="luma-design-kit.zip" href={artPath('luma-design-kit.zip')}>
        {row(
          <Layers3 />,
          custom ? '默认设计包' : '可编辑设计资源',
          '42 组组件 · 320 个变体 · 3 套模板 · SVG 与 Figma 脚本',
        )}
      </a>
      <a download="luma-ui-1.0.0.tgz" href={artPath('luma-ui-1.0.0.tgz')}>
        {row(<Package />, 'React 组件包', 'v1.0.0 · ESM、类型声明和独立样式')}
      </a>
      <button type="button" onClick={() => downloadFile('luma-theme.css', themeCSS(theme))}>
        {row(<FileCode2 />, '当前主题样式', 'CSS · 当前色彩、圆角与动效变量')}
      </button>
      <button type="button" onClick={tokenFile}>
        {row(<FileJson />, '设计令牌', 'JSON · 明暗主题与完整色阶')}
      </button>
      <a download="luma-assets.zip" href={artPath('luma-assets.zip')}>
        {row(<Images />, '示例素材', 'ZIP · 图片、头像和三段演示音频')}
      </a>
      <a className="download-help" href="#/guide" onClick={close}>
        查看接入指南
        <ChevronRight />
      </a>
    </Dialog>
  )
}

export function Footer() {
  return (
    <footer className="page-wrap footer">
      <span>
        Luma UI <small>v1.0.0</small>
      </span>
      <span>React · TypeScript</span>
      <button type="button" onClick={() => window.scrollTo(0, 0)}>
        回到顶部
        <ArrowUp />
      </button>
    </footer>
  )
}
