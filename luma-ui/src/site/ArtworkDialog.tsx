import { useState, useRef, useEffect, useMemo } from 'react'
import type { CSSProperties } from 'react'
import { Check, ChevronLeft, ChevronRight, Copy, Download, Moon, ScanLine, Sun } from 'lucide-react'
import { Button, Dialog, IconButton, Switch, Spinner, Segmented, useLuma, useToast } from '../lib'
import type { ColorMode } from '../lib'
import { artPath, copyText, downloadFile } from './utils'
import type { CatalogEntry, Settings } from './catalog'
import type { componentArtwork } from './designKit'

type Drawings = Awaited<ReturnType<typeof componentArtwork>>
type Props = { entry: CatalogEntry; settings: Settings }

const stateNames: Record<string, string> = {
  default: '默认',
  normal: '默认',
  loading: '加载中',
  disabled: '禁用',
  focus: '聚焦',
  success: '成功',
  error: '错误',
  selected: '已选',
  remove: '可移除',
  on: '开启',
  off: '关闭',
  mixed: '部分选中',
  query: '有内容',
  empty: '未选择',
  open: '展开',
  closed: '收起',
  follow: '未关注',
  following: '已关注',
}
function selectInitial(choices: Settings[], settings: Settings) {
  const target = { ...settings }
  if (settings.removable === 'true') target.state = 'remove'
  if (settings.indeterminate === 'true') target.state = 'mixed'
  if (settings.loading === 'true') target.state = 'loading'
  if (settings.disabled === 'true') target.state = 'disabled'
  if (settings.dot === 'true') target.count = 'dot'
  const score = (row: Settings) =>
    Object.entries(row).filter(([name, value]) => target[name] === value).length
  return choices.reduce(
    (best, current, index) => (score(current) > score(choices[best]) ? index : best),
    0,
  )
}
function valueLabel(entry: CatalogEntry, key: string, value: string) {
  if (key === 'state') {
    if (entry.id === 'Checkbox' && ['on', 'off'].includes(value)) return value === 'on' ? '选中' : '未选'
    return stateNames[value] ?? value
  }
  if (key === 'count' && value === 'dot') return '圆点'
  const field = entry.controls.find((c) => c.name === key)
  return field?.values.find((v) => v.id === value)?.label ?? value
}

function ArtworkPanel({ entry, settings }: Props) {
  const theme = useLuma()
  const { toast } = useToast()
  const [pack, setPack] = useState<Drawings>()
  const [index, setIndex] = useState(0)
  const [mode, setMode] = useState<ColorMode>(theme.mode)
  const [scene, setScene] = useState(true)
  const [failed, fail] = useState(false)
  const [attempt, retry] = useState(0)
  const [copied, mark] = useState('')
  const timer = useRef<number>(undefined)
  useEffect(() => {
    let current = true
    fail(false)
    import('./designKit')
      .then(({ componentArtwork }) => {
        if (!current) return
        return componentArtwork(theme, artPath('luma-design-kit.zip'), entry.id)
      })
      .then((data) => {
        if (!current || !data) return
        setIndex(selectInitial(data.variants, settings))
        setPack(data)
      })
      .catch(() => {
        if (current) fail(true)
      })
    return () => {
      current = false
      clearTimeout(timer.current)
    }
  }, [entry, settings, theme, attempt])
  const image = useMemo(() => pack?.draw(index, mode, scene), [pack, index, mode, scene])
  if (failed)
    return (
      <div role="alert" className="artwork-pending">
        设计稿暂时无法加载
        <Button size="sm" onClick={() => retry(attempt + 1)}>
          重新加载
        </Button>
      </div>
    )
  if (!pack || !image)
    return (
      <div role="status" className="artwork-pending">
        <Spinner />
        正在准备设计变体…
      </div>
    )

  const { variants } = pack
  const row = variants[index]
  const steps = Object.keys(row)
  const choose = (key: string, option: string) => {
    const match = { ...row, [key]: option }
    const at = variants.findIndex((v) => steps.every((k) => v[k] === match[k]))
    if (at >= 0) setIndex(at)
  }
  const copy = async () => {
    if (await copyText(image.markup)) {
      mark(image.filename)
      clearTimeout(timer.current)
      timer.current = window.setTimeout(() => mark(''), 1600)
    } else toast({ message: '复制受限，可以下载 SVG 文件', intent: 'info' })
  }
  const saved = copied === image.filename
  return (
    <>
      <div className="artwork-nav">
        <Segmented
          aria-label="设计稿外观"
          variant="soft"
          size="sm"
          value={mode}
          onValueChange={setMode}
          options={[
            { label: '浅色', icon: <Sun />, value: 'light' },
            { label: '深色', icon: <Moon />, value: 'dark' },
          ]}
        />
        <div>
          <IconButton
            size="sm"
            variant="ghost"
            aria-label="上一个变体"
            onClick={() => setIndex((index - 1 + variants.length) % variants.length)}
          >
            <ChevronLeft />
          </IconButton>
          <output aria-live="polite" aria-label="变体位置">
            {index + 1} / {variants.length}
          </output>
          <IconButton
            size="sm"
            variant="ghost"
            aria-label="下一个变体"
            onClick={() => setIndex((index + 1) % variants.length)}
          >
            <ChevronRight />
          </IconButton>
        </div>
      </div>
      <div
        className="artwork-paper"
        data-mode={mode}
        style={{ '--paper': pack.surface[mode] } as CSSProperties}
      >
        <img
          width={image.viewWidth}
          height={image.viewHeight}
          src={'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(image.markup)}
          alt={entry.title + ' · ' + steps.map((key) => valueLabel(entry, key, row[key])).join(' · ')}
        />
      </div>
      <div className="artwork-info">
        <span>
          {Math.round(image.width * 10) / 10} × {Math.round(image.height * 10) / 10} px
        </span>
        {image.hasScene ? (
          <Switch label="示例底图" size="sm" checked={scene} onCheckedChange={setScene} />
        ) : (
          <span>SVG 矢量图层</span>
        )}
      </div>
      <div className="artwork-choices">
        {steps.map((key) => {
          const field = entry.controls.find((c) => c.name === key)
          const label = field?.label ?? (key === 'state' ? '状态' : key)
          const choices = [...new Set(variants.map((v) => v[key]))]
          return (
            <div key={key} className="knob" role="group" aria-label={label}>
              <span>{label}</span>
              <div>
                {choices.map((option) => (
                  <button
                    type="button"
                    key={option}
                    title={key + '=' + option}
                    aria-pressed={row[key] === option}
                    onClick={() => choose(key, option)}
                  >
                    {valueLabel(entry, key, option)}
                  </button>
                ))}
              </div>
            </div>
          )
        })}
      </div>
      <div className="artwork-actions">
        <Button variant="tonal" onClick={copy} leading={saved ? <Check /> : <Copy />}>
          {saved ? '已复制' : '复制 SVG'}
        </Button>
        <Button
          onClick={() => downloadFile(image.filename, image.markup, 'image/svg+xml;charset=utf-8')}
          leading={<Download />}
        >
          下载 SVG
        </Button>
      </div>
    </>
  )
}

export function ArtworkDialog(props: Props) {
  return (
    <Dialog
      className="artwork-dialog"
      title={props.entry.title + ' · 设计稿'}
      description="从设计包的精选变体中选择，导出独立的 SVG 图层。"
      trigger={
        <button type="button" title="预览和导出 SVG 设计稿">
          <ScanLine />
          设计稿
        </button>
      }
    >
      <ArtworkPanel {...props} />
    </Dialog>
  )
}
