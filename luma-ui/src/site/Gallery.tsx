import { useState } from 'react'
import {
  ArrowUpRight,
  Check,
  ChevronRight,
  Grid2X2,
  LayoutGrid,
  List,
  SlidersHorizontal,
} from 'lucide-react'
import { clsx } from 'clsx'
import { useLuma } from '../lib'
import { categories, components } from './catalog'
import type { Category } from './catalog'
import { Sample, sampleBackground } from './Samples'
import { useSaved, openComponent, palette, swatchStyle } from './utils'
import type { ThemeControl } from './utils'

export function Swatches({ prefs, patch, custom }: { custom?: () => void } & ThemeControl) {
  const { colors } = useLuma()
  const isCustom = !palette.some(([code]) => code === prefs.seed)
  return (
    <div className="swatches" role="group" aria-label="快速切换主题色">
      {palette.map(([code, name]) => (
        <button
          key={code}
          className="swatch"
          type="button"
          aria-pressed={prefs.seed === code}
          aria-label={name}
          title={name}
          onClick={() => patch({ seed: code })}
          style={swatchStyle(code, colors.page)}
        >
          {prefs.seed === code && <Check />}
        </button>
      ))}
      {custom && (
        <button
          type="button"
          className="swatch custom"
          aria-pressed={isCustom}
          title="自定义颜色或从图片取色"
          aria-label="自定义颜色或从图片取色"
          onClick={custom}
          style={isCustom ? swatchStyle(prefs.seed, colors.page) : undefined}
        >
          {isCustom && <Check />}
        </button>
      )}
    </div>
  )
}
export function Gallery({ prefs, patch, onTheme }: { onTheme: () => void } & ThemeControl) {
  const [category, select] = useState<Category>('全部')
  const [view, setView] = useSaved<'grid' | 'list'>('view', 'grid', (v) =>
    v === 'list' ? 'list' : 'grid',
  )
  const filtered = components.filter((c) => category === '全部' || c.group === category)
  return (
    <main id="content" className="page-wrap gallery-page" key="gallery">
      <div className="gallery-title">
        <h1>
          组件总览
          <span className="count" aria-live="polite">
            {filtered.length}
          </span>
        </h1>
        <div className="theme-actions">
          <span className="palette-label">主题色</span>
          <Swatches prefs={prefs} patch={patch} custom={onTheme} />
          <span className="short-rule" />
          <button type="button" onClick={onTheme} aria-label="主题设置" className="theme-trigger">
            <SlidersHorizontal />
            <span>主题设置</span>
          </button>
        </div>
      </div>
      <div className="gallery-tools">
        <div className="filters" role="group" aria-label="按分类筛选">
          {categories.map((group) => (
            <button
              type="button"
              key={group}
              aria-pressed={group === category}
              onClick={(e) => {
                select(group)
                if (
                  e.currentTarget.parentElement &&
                  e.currentTarget.parentElement.scrollWidth > e.currentTarget.parentElement.clientWidth
                )
                  e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' })
              }}
            >
              {group === '全部' && <Grid2X2 />}
              {group}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="view-switch"
          aria-label={view === 'grid' ? '切换到列表视图' : '切换到网格视图'}
          onClick={() => setView(view === 'grid' ? 'list' : 'grid')}
        >
          {view === 'grid' ? <List /> : <LayoutGrid />}
        </button>
        <div className="view-mode" role="group" aria-label="展示布局">
          <button
            type="button"
            aria-label="网格视图"
            title="网格视图"
            aria-pressed={view === 'grid'}
            onClick={() => setView('grid')}
          >
            <LayoutGrid />
          </button>
          <button
            type="button"
            aria-label="列表视图"
            title="列表视图"
            aria-pressed={view === 'list'}
            onClick={() => setView('list')}
          >
            <List />
          </button>
        </div>
      </div>
      {view === 'grid' ? (
        <section aria-label="组件示例" className="showcase-grid" key={category}>
          {filtered.map((entry) => {
            const bg = sampleBackground(entry.id)
            const media = !!bg || ['ImageCard', 'Carousel'].includes(entry.id)
            return (
              <article
                key={entry.id}
                className={clsx('demo-card', media && 'on-photo')}
                data-sample={entry.id}
                style={bg ? { backgroundImage: 'url("' + bg + '")' } : undefined}
              >
                <header>
                  <h2>
                    <button
                      type="button"
                      title={'查看' + entry.title + '的变体与代码'}
                      onClick={() => openComponent(entry.id)}
                    >
                      <span>{entry.title}</span>
                      <small>
                        {entry.id === 'MusicPlayer'
                          ? 'Music Player'
                          : entry.id === 'ControlPanel'
                            ? 'Controls'
                            : entry.id === 'ImageCard'
                              ? 'Image Card'
                              : entry.id === 'TabBar'
                                ? 'Tab Bar'
                                : entry.id}
                      </small>
                      <ArrowUpRight aria-hidden className="demo-open" />
                      <span className="lu-sr-only">，查看变体与代码</span>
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
          })}
        </section>
      ) : (
        <section aria-label="组件列表" className="showcase-list">
          {filtered.map((entry) => (
            <button type="button" key={entry.id} onClick={() => openComponent(entry.id)}>
              <span className="list-name">
                <strong>{entry.title}</strong>
                <span>{entry.id}</span>
              </span>
              <span className="list-group">{entry.group}</span>
              <span className="list-desc">{entry.desc}</span>
              <ChevronRight />
            </button>
          ))}
        </section>
      )}
    </main>
  )
}
