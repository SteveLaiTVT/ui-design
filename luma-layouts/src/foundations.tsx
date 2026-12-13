import { useMemo, useRef } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import {
  SlidersHorizontal,
  Download,
  Check,
  Grid2X2,
  Layers3,
  Sparkles,
  ArrowUpRight,
  Volume2,
  Heart,
  Play,
  RotateCcw,
  ChevronRight,
  Columns3,
  PanelLeft,
  PanelsTopLeft,
  Smartphone,
} from 'lucide-react'
import {
  Button,
  Surface,
  Slider,
  Switch,
  Segmented,
  designTokens,
  contrastRatio,
  spaceScale,
  typeScale,
  motionScale,
  useLuma,
  useToast,
  colorsFromImage,
  createPalettes,
  tones,
} from '../../luma-ui/src/lib'
import type { Material } from '../../luma-ui/src/lib'
import { wallpapers } from '../../luma-ui/src/site/assets'
import { palette, downloadFile, copyText } from '../../luma-ui/src/site/utils'
import { Icon } from './screen'
import { families } from './model'
import type { Demo } from './model'

function Page({
  demo,
  head,
  left,
  right,
  className = '',
}: {
  demo: Demo
  head: ReactNode
  left: ReactNode
  right: ReactNode
  className?: string
}) {
  const { style: m } = demo
  return (
    <main
      className={
        'document-page ' +
        className +
        (m.dual ? ' duo' : m.tablet || m.landscape ? ' paper-wide' : ' paper-small viewport-scroll')
      }
    >
      <div className={'paper-first ' + (m.dual ? 'viewport-scroll' : '')}>
        {head}
        <div className="paper-group">{left}</div>
      </div>
      <div className={'paper-second paper-group ' + (m.dual ? 'viewport-scroll' : '')}>{right}</div>
    </main>
  )
}
function Box({
  title,
  children,
  action,
  className = '',
}: {
  title: string
  children: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <section className={'paper-box ' + className}>
      <header>
        <h2>{title}</h2>
        {action}
      </header>
      {children}
    </section>
  )
}
function Copy({ value, name }: { value: string; name: string }) {
  const { toast } = useToast()
  return (
    <Icon
      label={'复制' + name}
      onClick={async () => toast((await copyText(value)) ? '已复制' + name : '可手动选择复制')}
    >
      <CopyIcon />
    </Icon>
  )
}
function CopyIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
      <rect x="8" y="8" width="13" height="13" rx="3" />
      <path d="M4 16Q2 16 2 13V5Q2 2 5 2H13Q16 2 16 5" />
    </svg>
  )
}
const tint = (bg: string) => (contrastRatio('#ffffff', bg) > 4 ? '#ffffff' : '#161721')
const titles = ['动态色彩', '表面材质', '文字间距', '动效']
const surfaces = [
  ['solid', '实底'],
  ['soft', '柔和'],
  ['outline', '描边'],
  ['elevated', '悬浮'],
  ['frosted', '磨砂'],
  ['liquid', '液态'],
] as const
const typeLabels = ['展示', '标题', '小标题', '副标题', '正文', '标签', '注释']
export function Foundations({ open, ...demo }: Demo & { open: () => void }) {
  const { config: c, change } = demo
  const { base: step, backdrop: pic, material: mi } = c
  const { strength, blur, volume, picked, speed, liked: active, more, playback: again } = c
  const adjust = (strength: number) => change({ strength })
  const frost = (blur: number) => change({ blur })
  const set = (volume: number) => change({ volume })
  const act = (liked: boolean) => change({ liked })
  const expand = (more: boolean) => change({ more })
  const { toast } = useToast()
  const theme = useLuma()
  const colors = theme.colors
  const ramps = useMemo(() => createPalettes(c.theme.seed), [c.theme.seed])
  const which = useRef(0)
  const seed = (value: string) => change({ theme: { ...c.theme, seed: value } })
  const get = (i: number) => {
    change({ backdrop: i })
    if (step !== 0) return
    const key = ++which.current
    colorsFromImage(wallpapers[i].src)
      .then((choices) => {
        if (key === which.current) {
          change({ picked: choices })
          seed(choices[0])
        }
      })
      .catch(() => toast('请重试取色'))
  }
  const copy = async (value: string) =>
    toast((await copyText(value)) ? '已复制 ' + value : '色值为 ' + value)
  const selectedPhoto = wallpapers[pic]
  const images = (
    <div className="paper-photos">
      {wallpapers.map(({ src, alt }, i) => (
        <button
          key={alt}
          aria-label={step === 0 ? '从' + alt + '取色' : '切换至' + alt}
          aria-pressed={pic === i}
          onClick={() => get(i)}
        >
          <img src={src} alt="" />
        </button>
      ))}
    </div>
  )
  const head = (
    <>
      <div className="paper-title">
        <h1>设计基础</h1>
        <div>
          <Icon label="主题设置" onClick={open}>
            <SlidersHorizontal />
          </Icon>
          <Icon
            label="导出设计令牌"
            onClick={() =>
              downloadFile(
                'Luma-Tokens.json',
                JSON.stringify(designTokens(theme), null, 2),
                'application/json',
              )
            }
          >
            <Download />
          </Icon>
        </div>
      </div>
      <div className="scroll-row local-tabs">
        {titles.map((title, i) => (
          <button
            key={title}
            aria-pressed={i === step}
            onClick={(e) => {
              const target = e.currentTarget
              const wrap = target.parentElement!
              wrap.scrollLeft +=
                target.getBoundingClientRect().left -
                wrap.getBoundingClientRect().left -
                (wrap.clientWidth - target.clientWidth) / 2
              change({ base: i })
            }}
          >
            {title}
          </button>
        ))}
      </div>
    </>
  )
  const paint = (
    <div className="paper-photo" style={{ backgroundImage: 'url("' + selectedPhoto.src + '")' }}>
      {step === 0 ? (
        <button className="photo-pick" onClick={() => get(pic)}>
          <Sparkles />
          从图片取色
        </button>
      ) : (
        <Surface
          radius="xl"
          material={surfaces[mi][0]}
          refraction={strength}
          className="surface-preview"
          style={{ '--lu-glass-blur': blur + 'px' } as CSSProperties}
        >
          <div>
            <i>
              <Volume2 />
            </i>
            <b>媒体音量</b>
            <span>{volume}%</span>
          </div>
          <Slider aria-label="媒体音量" value={volume} onValueChange={set} />
        </Surface>
      )}
    </div>
  )
  if (step === 0) {
    const roles = [
      ['primary', '主色'],
      ['primary-soft', '主色容器'],
      ['secondary', '辅助色'],
      ['tertiary', '点缀色'],
      ['ink', '正文'],
      ['secondary-ink', '辅助文字'],
      ['page', '页面底色'],
      ['surface', '表面'],
      ['success', '成功'],
      ['warning', '提醒'],
      ['info', '信息'],
      ['danger', '危险'],
    ] as const
    return (
      <Page
        demo={demo}
        head={head}
        className="color-paper"
        left={
          <>
            {paint}
            {images}
            <Box
              title="主题色"
              action={
                <button className="seed-copy" onClick={() => copy(c.theme.seed)}>
                  {c.theme.seed.toUpperCase()}
                  <CopyIcon />
                </button>
              }
            >
              <div className="paper-colors">
                {(picked.length ? picked : palette.map((v) => v[0])).map((v) => (
                  <button
                    title={v}
                    key={v}
                    aria-pressed={v === c.theme.seed}
                    style={{ background: v, color: tint(v) }}
                    onClick={() => seed(v)}
                  >
                    {v === c.theme.seed && <Check />}
                  </button>
                ))}
              </div>
            </Box>
            <Box title="文字对比度">
              {(
                [
                  ['主按钮', 'on-primary', 'primary'],
                  ['正文', 'ink', 'surface'],
                  ['辅助文字', 'muted-ink', 'page'],
                ] as const
              ).map(([n, t, b]) => (
                <div className="contrast" key={t}>
                  <i style={{ color: colors[t], background: colors[b] }}>Aa</i>
                  <b>{n}</b>
                  <span>{contrastRatio(colors[t], colors[b]).toFixed(2)} ∶ 1</span>
                </div>
              ))}
            </Box>
          </>
        }
        right={
          <>
            <Box title="界面颜色">
              <div className="role-palette">
                {roles.map(([key, n]) => (
                  <button key={n} onClick={() => copy(colors[key])} title={key}>
                    <i style={{ background: colors[key] }} />
                    <b>{n}</b>
                    <small>{colors[key].toUpperCase()}</small>
                  </button>
                ))}
              </div>
            </Box>
            <Box title="色阶">
              <div className="ramp">
                {Object.entries(ramps).map(([k, values]) => (
                  <div key={k}>
                    {tones.map((t) => (
                      <button
                        style={{ background: values[t] }}
                        key={t}
                        onClick={() => copy(values[t])}
                        title={k + ' ' + t + ' · ' + values[t]}
                        aria-label={k + ' ' + t}
                      />
                    ))}
                  </div>
                ))}
              </div>
            </Box>
          </>
        }
      />
    )
  }
  if (step === 1) {
    const current = surfaces[mi][0] as Material
    const glass = current === 'frosted' || current === 'liquid'
    return (
      <Page
        demo={demo}
        head={head}
        className="surface-paper"
        left={
          <>
            {paint}
            {images}
            <Box
              title={surfaces[mi][1] + '材质'}
              action={
                <Icon
                  label="重置材质"
                  onClick={() => {
                    change({ material: 5, backdrop: 0, strength: 16, blur: 18 })
                  }}
                >
                  <RotateCcw />
                </Icon>
              }
            >
              <div className="material-controls">
                <Slider
                  label="背景模糊"
                  value={blur}
                  onValueChange={frost}
                  disabled={!glass || c.theme.opaque}
                  min={0}
                  max={36}
                  showValue
                  formatValue={(n) => n + ' px'}
                />
                <Slider
                  label="边缘折射"
                  value={strength}
                  onValueChange={adjust}
                  disabled={current !== 'liquid' || c.theme.opaque}
                  min={0}
                  max={32}
                  showValue
                  formatValue={(n) => n + ' px'}
                />
                <Switch
                  label="降低透明度"
                  checked={c.theme.opaque}
                  onCheckedChange={(v) => change({ theme: { ...c.theme, opaque: v } })}
                />
              </div>
            </Box>
            <Button
              block
              variant="tonal"
              trailing={<ArrowUpRight />}
              onClick={() =>
                change({
                  scene: 'library',
                  component: 'Surface',
                  category: '全部',
                  query: '',
                  inspect: 0,
                  designs: {
                    ...c.designs,
                    Surface: { ...c.designs.Surface, material: current, radius: 'lg' },
                  },
                })
              }
            >
              查看材质面板
            </Button>
          </>
        }
        right={
          <Box title="材质对比">
            <div className="materials">
              {surfaces.map(([id, n], i) => (
                <button onClick={() => change({ material: i })} key={id} aria-pressed={mi === i}>
                  <div style={{ backgroundImage: 'url("' + selectedPhoto.src + '")' }}>
                    <Surface material={id} radius="md" refraction={i === 5 ? 10 : 0}>
                      <Layers3 />
                    </Surface>
                  </div>
                  <b>{n}</b>
                  <span>{id}</span>
                </button>
              ))}
            </div>
          </Box>
        }
      />
    )
  }
  if (step === 2)
    return (
      <Page
        demo={demo}
        head={head}
        left={
          <Box title="文字层级">
            {Object.entries(typeScale).map(([key, v], i) => (
              <div key={key} className="type-sample">
                <strong
                  style={{
                    fontSize: v.size,
                    lineHeight: v.line + 'px',
                    fontWeight: v.weight,
                    letterSpacing: v.tracking + 'em',
                  }}
                >
                  {typeLabels[i]} Aa
                </strong>
                <span>
                  {v.size} / {v.line} px
                </span>
              </div>
            ))}
          </Box>
        }
        right={
          <>
            <Box title="间距">
              {Object.entries(spaceScale)
                .slice(1)
                .map(([k, n]) => (
                  <div className="space-sample" key={k}>
                    <b>space/{k}</b>
                    <i style={{ width: n }} />
                    <span>{n} px</span>
                  </div>
                ))}
            </Box>
            <Box title="圆角">
              <div className="radius-samples">
                {['xs', 'sm', 'md', 'lg', 'xl'].map((k) => (
                  <span key={k}>
                    <i style={{ borderRadius: 'var(--lu-radius-' + k + ')' }} />
                    {k.toUpperCase()}
                  </span>
                ))}
              </div>
            </Box>
          </>
        }
      />
    )
  const style = Object.values(motionScale)[speed]
  const reduced = c.theme.still || matchMedia('(prefers-reduced-motion:reduce)').matches
  return (
    <Page
      demo={demo}
      head={head}
      left={
        <>
          <div
            className="motion-example"
            style={{ '--duration': style.duration + 'ms', '--curve': style.easing } as CSSProperties}
          >
            <div className="jump-sample" key={again}>
              <button onClick={() => act(!active)} aria-label="切换喜欢" aria-pressed={active}>
                <Heart fill={active ? 'currentColor' : 'none'} />
              </button>
            </div>
          </div>
          <Segmented
            aria-label="选择动效"
            options={['快速', '标准', '弹性'].map((label, i) => ({ value: String(i), label }))}
            value={String(speed)}
            onValueChange={(v) => {
              change({ speed: +v, playback: again + 1 })
            }}
          />
          <Button
            variant="tonal"
            leading={<Play />}
            onClick={() => change({ playback: again + 1 })}
            disabled={reduced}
          >
            {reduced ? '已减少动效' : '重播动效'}
          </Button>
        </>
      }
      right={
        <>
          <Box title="过渡参数">
            <p className="read-copy">时长　{reduced ? 0 : style.duration} ms</p>
            <h4>{style.easing}</h4>
            <div className="spring-line">
              <svg viewBox="0 0 210 115">
                <path d="M5 5V108H205" fill="none" stroke="currentColor" opacity=".25" />
                <path
                  d={speed === 2 ? 'M5 108C41 18 61 -6 205 8' : 'M5 108C45 33 59 8 205 8'}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <Switch
              label="减少动效"
              checked={c.theme.still}
              onCheckedChange={(v) => change({ theme: { ...c.theme, still: v } })}
            />
          </Box>
          <Box title="折叠与展开">
            <button className="motion-btn" aria-expanded={more} onClick={() => expand(!more)}>
              <span>查看动效应用</span>
              <ChevronRight />
            </button>
            <div
              className="disclosure"
              data-open={more}
              style={{
                transitionTimingFunction: style.easing,
                transitionDuration: (reduced ? 0 : style.duration) + 'ms',
              }}
            >
              <p>快速动效适合按钮反馈，标准动效适合界面切换，弹性动效适合收藏与轻量提示。</p>
            </div>
          </Box>
        </>
      }
    />
  )
}

function Diagram({ demo, selection }: { demo: Demo; selection: number }) {
  const {
    config: { device: d },
    style: m,
  } = demo
  const side = m.dual || (m.tablet && selection === 1)
  const rail = m.tablet
  const picture = (i: number) => ['lake', 'cosmos', 'alps', 'cove'][i % 4] + '.webp'
  return (
    <div className="wire-holder">
      <div
        className="wire"
        data-table={m.table}
        style={{
          aspectRatio: d.w + '/' + d.h,
          width: 'min(100%, ' + Math.min(485, (260 * d.w) / d.h) + 'px)',
        }}
      >
        {rail && (
          <aside style={{ width: (100 * m.rail) / d.w + '%' }}>
            <img src={window.__ART__['mark.svg']} alt="" />
            <i />
            <i />
            <i />
            <i />
          </aside>
        )}
        <div className="wire-main">
          {Array.from({ length: side ? 2 : 1 }, (_, i) => {
            const detail = side ? i === 1 : selection === 1
            return (
              <section
                key={i}
                className={'wire-pane ' + (detail ? 'paper-detail' : '')}
                style={{ '--mock-cols': detail || m.split ? 1 : m.cards } as CSSProperties}
              >
                <div className="wire-head">
                  <i />
                  <i />
                </div>
                {detail ? (
                  <>
                    <img src={window.__ART__[picture(0)]} alt="" />
                    <div className="dot-row">
                      <i />
                      <i />
                      <i />
                    </div>
                    <div className="wire-lines">
                      <i />
                      <i />
                      <i />
                      <i />
                    </div>
                  </>
                ) : m.dual ? (
                  <div className="wire-lines">
                    <i />
                    <i />
                    <i />
                    <i />
                    <i />
                    <i />
                  </div>
                ) : (
                  <div className="wire-grid">
                    {Array.from({ length: m.cards * 3 }, (_, j) =>
                      j === 1 || j === 3 || j === 5 ? (
                        <img src={window.__ART__[picture(j)]} key={j} alt="" />
                      ) : (
                        <div key={j}>
                          <i />
                          <i />
                        </div>
                      ),
                    )}
                  </div>
                )}
                {!rail && (!side || (!m.table && i === 0) || (m.table && i === 1)) && (
                  <div className="wire-dock">
                    <i />
                    <i />
                    <i />
                    <i />
                  </div>
                )}
              </section>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export function Layouts(demo: Demo) {
  const { config: c, change, style: m } = demo
  const d = c.device
  const profile = families.find((f) => f.key === d.family)!
  const select = c.layoutChoice
  const choose = (layoutChoice: number) => change({ layoutChoice })
  const pane = m.split ? (d.w - m.gap) / 2 : d.w - m.rail
  const col = (pane - 2 * m.pad - (m.columns - 1) * m.space) / m.columns
  const nav = m.tablet ? (m.rail >= 160 ? '展开侧栏' : '紧凑侧栏') : m.split ? '左屏底部' : '底部导航'
  const content = m.split
    ? '左侧选择组件，右侧调节参数。两侧独立滚动，触控操作避开中缝。'
    : m.table
      ? '上半屏浏览目录，下半屏预览组件并切换变体，导航靠近手边。'
      : m.tablet
        ? '将导航移到侧边，组件网格随可用宽度变化。打开详情后，预览和参数并排显示。'
        : m.landscape
          ? '横屏时展示双列组件。打开详情后，预览和参数并排显示。'
          : '单列展示组件，操作集中在底部。进入详情时隐藏底部导航，给预览和设置留出空间。'
  const spec = JSON.stringify({ device: d, layout: m, unit: 'CSS px', column: +col.toFixed(2) }, null, 2)
  const head = (
    <div className="paper-title">
      <h1>布局规范</h1>
      <div>
        <Icon
          label="导出当前布局"
          onClick={() => downloadFile('Layout-' + d.w + 'x' + d.h + '.json', spec, 'application/json')}
        >
          <Download />
        </Icon>
      </div>
    </div>
  )
  const lines = [
    ['导航', nav],
    ['界面', m.title],
    ['网格', m.dual ? '2 × ' + m.columns + ' 栏' : m.columns + ' 栏'],
    ['单栏宽度', +col.toFixed(1) + ' px'],
    ['边距', m.pad + ' px'],
    ['列间距', m.space + ' px'],
    ...(m.dual
      ? [
          [m.split ? '单屏宽度' : '分区高度', +(m.split ? pane : (d.h - m.gap) / 2).toFixed(1) + ' px'],
          ['中缝', m.gap + ' px'],
        ]
      : m.tablet
        ? [['侧栏', m.rail + ' px']]
        : []),
  ]
  return (
    <Page
      demo={demo}
      head={head}
      className="layout-paper"
      left={
        <>
          <Box title={profile.name + ' · ' + d.w + ' × ' + d.h} action={<profile.icon />}>
            <Diagram demo={demo} selection={select} />
            {!m.dual && (
              <Segmented
                options={[
                  { label: '组件总览', value: '0' },
                  { label: '变体详情', value: '1' },
                ]}
                value={String(select)}
                aria-label="布局示意"
                onValueChange={(v) => choose(+v)}
              />
            )}
          </Box>
          <Button block variant="tonal" leading={<Grid2X2 />} onClick={() => change({ grid: !c.grid })}>
            {c.grid ? '隐藏网格' : '叠加布局网格'}
          </Button>
          <Button
            block
            variant="ghost"
            trailing={<ArrowUpRight />}
            onClick={() =>
              change({
                scene: 'library',
                category: '全部',
                component: select === 1 || m.dual ? 'MusicPlayer' : '',
                query: '',
                inspect: 0,
              })
            }
          >
            在组件库中查看
          </Button>
        </>
      }
      right={
        <>
          <Box title="当前布局" action={<Copy value={spec} name="布局参数" />}>
            <p className="read-copy">{content}</p>
            <div className="facts">
              {lines.map(([key, v]) => (
                <div key={key}>
                  <span>{key}</span>
                  <b>{v}</b>
                </div>
              ))}
            </div>
          </Box>
          <Box title="窗口适配">
            <div className="rule-list">
              {[
                [Smartphone, '紧凑窗口', '小于 640 px · 单列与底部导航'],
                [PanelLeft, '中等窗口', '640–999 px · 侧栏与双列'],
                [Columns3, '宽大窗口', '1000 px 起 · 多列网格'],
                [PanelsTopLeft, '折叠屏', '识别分区时优先避开中缝'],
              ].map(([Pic, title, detail], i) => {
                const H = Pic as typeof Smartphone
                return (
                  <div
                    key={i}
                    data-on={m.dual ? i === 3 : m.phone ? i === 0 : m.view === 'wide' ? i === 2 : i === 1}
                  >
                    <H />
                    <span>
                      <b>{String(title)}</b>
                      <small>{String(detail)}</small>
                    </span>
                  </div>
                )
              })}
            </div>
          </Box>
        </>
      }
    />
  )
}
