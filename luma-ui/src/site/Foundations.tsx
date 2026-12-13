import { useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import {
  ArrowRight,
  Check,
  ChevronRight,
  CircleCheck,
  Copy,
  Download,
  Eye,
  Flower2,
  ImagePlus,
  Layers,
  Paintbrush,
  Pipette,
  Play,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Volume2,
} from 'lucide-react'
import {
  Button,
  Slider,
  Switch,
  Surface,
  Segmented,
  Text,
  Tag,
  Stack,
  contrastRatio,
  createPalettes,
  tones,
  colorsFromImage,
  spaceScale,
  typeScale,
  motionScale,
  useLuma,
  useToast,
  designTokens,
} from '../lib'
import type { LumaTheme, Material, TypeRole } from '../lib'
import { Swatches } from './Gallery'
import { copyText, downloadFile, openComponent, swatchStyle } from './utils'
import type { ThemeControl } from './utils'
import { wallpapers } from './assets'
import { CodeBlock } from './Code'

export function PageTitle({
  title,
  onTheme,
  prefs,
  patch,
}: ThemeControl & { title: string; onTheme: () => void }) {
  return (
    <div className="gallery-title">
      <h1>{title}</h1>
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
  )
}
export function Foundations(props: ThemeControl & { onTheme: () => void }) {
  const [section, set] = useState(0)
  const theme = useLuma()
  return (
    <main id="content" className="page-wrap subpage foundations">
      <PageTitle title="设计基础" {...props} />
      <div className="gallery-tools">
        <div className="filters" role="group" aria-label="设计基础分类">
          {['动态色彩', '表面材质', '排版与布局', '动效'].map((text, i) => (
            <button key={text} type="button" aria-pressed={section === i} onClick={() => set(i)}>
              {text}
            </button>
          ))}
        </div>
        <button
          className="token-save"
          type="button"
          onClick={() =>
            downloadFile(
              'luma-tokens.json',
              JSON.stringify(designTokens(theme), null, 2),
              'application/json',
            )
          }
        >
          <Download />
          导出设计令牌
        </button>
      </div>
      {section === 0 && <ColorPage {...props} />}
      {section === 1 && <Materials />}
      {section === 2 && <Typography />}
      {section === 3 && <Motion {...props} />}
    </main>
  )
}

function PhotoSelector({
  selected,
  onSelect,
  extra,
}: {
  selected: number
  onSelect: (n: number) => void
  extra?: () => void
}) {
  return (
    <div className="photo-select">
      {wallpapers.map((p, i) => (
        <button
          key={i}
          type="button"
          aria-label={'使用' + p.alt}
          title={p.alt}
          onClick={() => onSelect(i)}
          aria-pressed={selected === i}
        >
          <img alt="" src={p.src} />
        </button>
      ))}
      {extra && (
        <button type="button" title="从本地图片提取颜色" aria-label="从本地图片提取颜色" onClick={extra}>
          <ImagePlus />
        </button>
      )}
    </div>
  )
}
type ColorKey = keyof LumaTheme['colors']
const roleColors: [ColorKey, string][] = [
  ['primary', '主色'],
  ['primary-soft', '主色容器'],
  ['secondary', '辅助色'],
  ['tertiary', '点缀色'],
  ['ink', '正文'],
  ['subtle', '次级表面'],
]
const semanticColors: [ColorKey, string][] = [
  ['success', '成功'],
  ['warning', '提醒'],
  ['danger', '危险'],
  ['info', '信息'],
]
const pairs: [string, ColorKey, ColorKey][] = [
  ['主要按钮', 'on-primary', 'primary'],
  ['柔和按钮', 'primary-ink', 'primary-soft'],
  ['正文', 'ink', 'surface'],
  ['辅助文字', 'muted-ink', 'page'],
]
function ColorPage({ prefs, patch, onTheme }: ThemeControl & { onTheme: () => void }) {
  const theme = useLuma()
  const { toast } = useToast()
  const [photo, select] = useState(0)
  const [extracted, set] = useState<string[]>([])
  const [pending, load] = useState(false)
  const runId = useRef(0)
  const [format, choose] = useState<'hex' | 'var'>('hex')
  const img = wallpapers[photo]
  const ramps = useMemo(() => createPalettes(prefs.seed), [prefs.seed])
  const apply = async (index: number) => {
    select(index)
    const task = ++runId.current
    load(true)
    try {
      const result = await colorsFromImage(wallpapers[index].src)
      if (runId.current !== task) return
      set(result)
      patch({ seed: result[0] })
    } catch {
      toast({ intent: 'danger', message: '取色失败，请重试' })
    } finally {
      if (runId.current === task) load(false)
    }
  }
  const copy = async (text: string) => {
    const ok = await copyText(text)
    toast(ok ? '已复制 ' + text : { message: '请手动复制 ' + text, intent: 'info' })
  }
  const roleButton = ([key, name]: [ColorKey, string]) => {
    const hex = theme.colors[key],
      text = format === 'hex' ? hex.toUpperCase() : 'var(--lu-' + key + ')'
    return (
      <button
        className="role-color"
        key={key}
        type="button"
        title={text}
        aria-label={'复制' + name + ' ' + text}
        style={{ background: hex, color: contrastRatio(hex, '#fff') >= 4.5 ? '#fff' : '#000000' }}
        onClick={() => copy(text)}
      >
        <span>
          {name}
          <Copy />
        </span>
        <b>{hex.toUpperCase()}</b>
      </button>
    )
  }
  return (
    <div className="foundation-stack">
      <section className="color-hero">
        <div className="photo-source" style={{ backgroundImage: 'url(' + img.src + ')' }}>
          <div>
            <h2>{img.alt}</h2>
            <Button variant="liquid" loading={pending} onClick={() => apply(photo)} leading={<Pipette />}>
              提取颜色
            </Button>
          </div>
          <div className="photo-bottom">
            <PhotoSelector selected={photo} extra={onTheme} onSelect={apply} />
            <div className="swatches">
              {extracted.map((c) => (
                <button
                  className="swatch"
                  key={c}
                  title={c}
                  type="button"
                  aria-label={'使用 ' + c}
                  aria-pressed={prefs.seed === c}
                  style={swatchStyle(c, theme.colors.surface)}
                  onClick={() => patch({ seed: c })}
                >
                  {c === prefs.seed && <Check />}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="paper color-roles">
          <div className="section-head">
            <h2>色彩角色</h2>
            <Segmented
              size="sm"
              aria-label="复制格式"
              options={
                [
                  { value: 'hex', label: 'HEX' },
                  { value: 'var', label: 'CSS' },
                ] as const
              }
              value={format}
              onValueChange={choose}
            />
          </div>
          <p>
            选择色块复制{format === 'hex' ? '十六进制颜色' : ' CSS 变量'}
            。种子色决定色相，文字与底色按明度分配。
          </p>
          <div className="role-grid">{roleColors.map(roleButton)}</div>
        </div>
      </section>
      <section className="paper color-ramp">
        <div className="section-head">
          <h2>色调阶梯</h2>
          <span className="seed-hint">
            <i style={{ background: prefs.seed }} />
            {prefs.seed.toUpperCase()}
          </span>
        </div>
        <p>
          使用 Material 的 HCT 模型为当前种子色生成 5 组调色板。0 为黑色，100 为白色。点击任一色块可复制
          HEX。
        </p>
        <div className="ramps-scroll">
          <div className="ramps">
            {(Object.entries(ramps) as [string, typeof ramps.primary][]).map(([scale, ramp], i) => (
              <div key={scale}>
                <span>{['主色', '辅助色', '点缀色', '中性色', '中性变体'][i]}</span>
                {tones.map((tone) => {
                  const hex = ramp[tone]
                  return (
                    <button
                      key={tone}
                      aria-label={scale + ' ' + tone + ' ' + hex}
                      type="button"
                      title={hex}
                      style={{
                        background: hex,
                        color: contrastRatio('#fff', hex) > 4.5 ? '#fff' : '#000000',
                      }}
                      onClick={() => copy(hex.toUpperCase())}
                    >
                      {tone}
                    </button>
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      </section>
      <div className="two-papers">
        <section className="paper">
          <h2>语义色</h2>
          <p>成功、提醒、危险与信息保持独立色相，随明暗外观调整。用文字或图标同时传达状态。</p>
          <div className="role-grid status-grid">{semanticColors.map(roleButton)}</div>
        </section>
        <section className="paper">
          <h2>对比度检查</h2>
          <p>
            按 WCAG 相对亮度计算当前实色组合。常规文字以 4.5∶1 为检查线，照片与玻璃需结合实际背景复核。
          </p>
          <div className="contrast-checks">
            {pairs.map(([name, fg, bg]) => {
              const ratio = contrastRatio(theme.colors[fg], theme.colors[bg])
              return (
                <div key={name}>
                  <b style={{ color: theme.colors[fg], background: theme.colors[bg] }}>Aa</b>
                  <span>{name}</span>
                  <strong>{ratio.toFixed(2)}∶1</strong>
                  {ratio >= 4.5 ? <CircleCheck aria-label="通过" /> : <Eye aria-label="待检查" />}
                </div>
              )
            })}
          </div>
        </section>
      </div>
    </div>
  )
}

const surfaces: [Material, string, string][] = [
  ['solid', '实底', '文字密集的正文、表单与长列表。'],
  ['soft', '柔和', '低强调度的分组和辅助操作。'],
  ['outline', '描边', '相同底色之上的卡片边界。'],
  ['elevated', '悬浮', '需要与底层内容分开的操作面板。'],
  ['frosted', '磨砂', '滚动内容上方的导航与工具栏。'],
  ['liquid', '液态', '照片或封面之上的短时控制。'],
]
function Materials() {
  const [photo, select] = useState(2)
  const [amount, set] = useState(15)
  const [blur, change] = useState(7)
  const [tint, fill] = useState(38)
  const [glint, light] = useState(true)
  const [lines, setLines] = useState(false)
  const [tone, choose] = useState<'light' | 'dark'>('light')
  const theme = useLuma()
  const [volume, setVol] = useState(63)
  const reduced = theme.transparency === 'reduced'
  const style = { '--lu-glass-blur': blur + 'px', '--lu-glass-fill': tint + '%' } as CSSProperties
  const code =
    'import type { CSSProperties } from "react"\nimport { Surface } from "@luma-design/ui"\nimport "@luma-design/ui/styles.css"\n\nexport default function Example() {\n  return (\n    <Surface material="liquid" tone="' +
    tone +
    '" radius="xl"\n      refraction={' +
    amount +
    '} interactiveLight={' +
    glint +
    '}\n      style={{\n        "--lu-glass-blur": "' +
    blur +
    'px",\n        "--lu-glass-fill": "' +
    tint +
    '%",\n        padding: 24,\n      } as CSSProperties}>\n      液态玻璃\n    </Surface>\n  )\n}'
  return (
    <div className="foundation-stack">
      <div className="material-hero">
        <div
          className="lens-field"
          data-lines={lines}
          style={lines ? undefined : { backgroundImage: 'url(' + wallpapers[photo].src + ')' }}
        >
          <div className="material-tools">
            <PhotoSelector
              selected={lines ? -1 : photo}
              onSelect={(n) => {
                select(n)
                setLines(false)
              }}
            />
            <button
              type="button"
              className="pattern-switch"
              aria-label="条纹背景"
              title="条纹背景"
              onClick={() => setLines(!lines)}
              aria-pressed={lines}
            />
          </div>
          <Surface
            material="liquid"
            tone={tone}
            interactiveLight={glint}
            style={style}
            refraction={amount}
            radius="xl"
            className="lens-tile"
          >
            <div>
              <span>
                <Volume2 />
              </span>
              <div>
                <b>环境音量</b>
                <small>Liquid Glass</small>
              </div>
              <strong>{volume}%</strong>
            </div>
            <Slider value={volume} onValueChange={setVol} aria-label="环境音量" variant="thin" />
          </Surface>
        </div>
        <section className="paper mat-knobs">
          <div className="section-head">
            <h2>液态玻璃</h2>
            <button
              type="button"
              className="token-save"
              onClick={() => {
                set(15)
                change(7)
                fill(38)
                setVol(63)
                light(true)
                choose('light')
                setLines(false)
                select(2)
              }}
            >
              <RefreshCw />
              重置
            </button>
          </div>
          <Segmented
            size="sm"
            aria-label="玻璃色调"
            options={
              [
                { value: 'light', label: '浅色玻璃' },
                { value: 'dark', label: '深色玻璃' },
              ] as const
            }
            value={tone}
            onValueChange={choose}
          />
          <Slider
            label="边缘折射"
            value={amount}
            max={32}
            onValueChange={set}
            showValue
            formatValue={(n) => n + ' px'}
            disabled={reduced}
          />
          <Slider
            label="背景模糊"
            value={blur}
            max={36}
            onValueChange={change}
            showValue
            formatValue={(n) => n + ' px'}
            disabled={reduced}
          />
          <Slider
            label="底色不透明度"
            min={10}
            value={tint}
            max={96}
            onValueChange={fill}
            showValue
            formatValue={(n) => n + '%'}
            disabled={reduced}
          />
          <div className="mat-toggle">
            <span>跟随指针的高光</span>
            <Switch
              checked={glint}
              onCheckedChange={light}
              aria-label="跟随指针的高光"
              disabled={reduced || theme.motion === 'reduced'}
            />
          </div>
          <p>
            {reduced
              ? '降低透明度已开启。可在主题设置中恢复玻璃效果。'
              : '条纹背景便于观察折射。部分浏览器只显示背景模糊或实色。'}
          </p>
        </section>
      </div>
      <div className="material-cards">
        {surfaces.map(([material, label, usage], i) => (
          <article key={material} className="paper">
            <div
              className="surface-specimen"
              style={i > 3 ? { backgroundImage: 'url(' + wallpapers[0].src + ')' } : undefined}
            >
              <Surface material={material} refraction={i === 5 ? 15 : 0} radius="lg">
                <Layers />
                {label}
              </Surface>
            </div>
            <div>
              <h3>
                {label}
                <span>{material}</span>
              </h3>
              <p>{usage}</p>
            </div>
          </article>
        ))}
      </div>
      <CodeBlock code={code} label="当前材质参数" filename="LiquidSurface.tsx" />
    </div>
  )
}

const typeNames = ['展示标题', '页面标题', '卡片标题', '小标题', '正文', '按钮与标签', '辅助说明']
const phrases = [
  '山与海之间',
  '周末出游计划',
  '夏天的湖畔音乐会',
  '沿途风景',
  '听风吹过松林，看日落染红整座山。',
  '保存到收藏夹',
  '3 分钟前 · 瑞士',
]
function Typography() {
  const theme = useLuma()
  const [content, set] = useState('')
  return (
    <div className="foundation-stack">
      <section className="paper typography">
        <div className="section-head">
          <h2>文字层级</h2>
          <input
            placeholder="输入文字试排"
            value={content}
            aria-label="输入文字试排"
            onChange={(e) => set(e.target.value)}
            maxLength={48}
          />
        </div>
        {Object.entries(typeScale).map(([token, spec], i) => (
          <div key={token} className="font-row">
            <div>
              <strong>{typeNames[i]}</strong>
              <span>{token}</span>
            </div>
            <Text variant={token as TypeRole}>{content || phrases[i]}</Text>
            <span>
              {spec.size} / {spec.line} px · {spec.weight}
            </span>
          </div>
        ))}
      </section>
      <div className="two-papers">
        <section className="paper space-paper">
          <h2>间距</h2>
          <p>以 4 px 为基础单位。相邻控件优先选 8 到 12 px，内容分区可用 24 到 32 px。</p>
          <div>
            {Object.entries(spaceScale)
              .slice(1)
              .map(([step, val]) => (
                <div key={step}>
                  <code>{step}</code>
                  <i style={{ width: val }} />
                  <span>{val} px</span>
                </div>
              ))}
          </div>
        </section>
        <section className="paper">
          <h2>圆角</h2>
          <p>主题中切换紧凑、标准或圆润，下面五档圆角同步更新。胶囊控件保持完整弧面。</p>
          <div className="radii">
            {['xs', 'sm', 'md', 'lg', 'xl'].map((s) => (
              <div key={s}>
                <div style={{ borderRadius: theme.variables['--lu-radius-' + s] }}>{s}</div>
                <span>{theme.variables['--lu-radius-' + s]}</span>
              </div>
            ))}
          </div>
          <Stack direction="row" gap={2} wrap>
            <Tag shape="pill">胶囊</Tag>
            <Tag shape="rounded">圆角标签</Tag>
            <Tag variant="outline" shape="rounded">
              描边标签
            </Tag>
          </Stack>
        </section>
      </div>
    </div>
  )
}

function Motion({ prefs, patch }: ThemeControl) {
  const [go, play] = useState(false)
  const motion = Object.entries(motionScale)
  return (
    <div className="foundation-stack">
      <section className="paper motion-page">
        <div className="section-head">
          <h2>动效节奏</h2>
          <Switch
            label="减少动态效果"
            checked={prefs.motion === 'reduced'}
            onCheckedChange={(v) => patch({ motion: v ? 'reduced' : 'auto' })}
          />
        </div>
        <p>轻触反馈用 160 ms，面板和选中状态用 280 ms。弹性曲线有轻微回弹，适合移动指示器。</p>
        <div className="motion-rows">
          {motion.map(([name, config], i) => (
            <div key={name}>
              <div>
                <strong>{['即时反馈', '标准过渡', '弹性位移'][i]}</strong>
                <small>
                  {name} · {config.duration} ms
                </small>
              </div>
              <button
                type="button"
                aria-label={'演示 ' + name}
                onClick={() => play(!go)}
                className="motion-lane"
                aria-pressed={go}
              >
                <span style={{ transition: 'transform ' + config.duration + 'ms ' + config.easing }}>
                  {[<Sparkles />, <Paintbrush />, <Flower2 />][i]}
                </span>
              </button>
              <code>{config.easing}</code>
            </div>
          ))}
        </div>
        <Button leading={<Play />} onClick={() => play(!go)}>
          {go ? '反向播放' : '播放动效'}
        </Button>
      </section>
      <div className="two-papers">
        <section className="paper">
          <h2>按压反馈</h2>
          <p>手指落下时轻微缩放，抬起后恢复。响应系统减少动态效果的偏好。</p>
          <Button
            leading={<Layers />}
            trailing={<ChevronRight />}
            onClick={() => openComponent('Button')}
          >
            试用按钮
          </Button>
        </section>
        <section className="paper">
          <h2>面板进出</h2>
          <p>底部面板从触发区域附近移入，关闭后将焦点交还给原来的入口。</p>
          <Button variant="tonal" trailing={<ArrowRight />} onClick={() => openComponent('Sheet')}>
            试用抽屉面板
          </Button>
        </section>
      </div>
    </div>
  )
}
