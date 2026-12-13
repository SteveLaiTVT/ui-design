import { useEffect, useRef, useState } from 'react'
import {
  Check,
  CircleCheck,
  Copy,
  Download,
  ImagePlus,
  Monitor,
  Moon,
  Pipette,
  RotateCcw,
  Sun,
} from 'lucide-react'
import {
  Sheet,
  Segmented,
  Switch,
  Button,
  IconButton,
  colorsFromImage,
  normalizeSeed,
  themeCSS,
  useLuma,
  useToast,
} from '../lib'
import type { Radius, ThemeMode } from '../lib'
import { Swatches } from './Gallery'
import { defaults, downloadFile, copyText, checkColor, swatchStyle } from './utils'
import type { ThemeControl } from './utils'
import { wallpapers } from './assets'

export function ThemeStudio({ prefs, patch, close }: ThemeControl & { close: () => void }) {
  const theme = useLuma()
  const { toast } = useToast()
  const [color, setColor] = useState(prefs.seed)
  const [picked, setPicked] = useState<string[]>([])
  const [src, select] = useState('')
  const [error, setError] = useState('')
  const [drag, setDrag] = useState(false)
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const sequence = useRef(0)
  const file = useRef<HTMLInputElement>(null)
  const colorBox = useRef<HTMLInputElement>(null)
  const timer = useRef<number>(undefined)
  const objectUrl = useRef('')
  useEffect(() => setColor(prefs.seed), [prefs.seed])
  useEffect(
    () => () => {
      sequence.current++
      if (objectUrl.current) URL.revokeObjectURL(objectUrl.current)
      clearTimeout(timer.current)
    },
    [],
  )
  const update = (input: string) => {
    const raw = input.trim()
    try {
      patch({ seed: normalizeSeed(raw) })
      setError('')
    } catch {
      setError('请输入 3 位或 6 位十六进制色值')
    }
  }
  const pick = async (source: File | string) => {
    const current = ++sequence.current
    setBusy(true)
    setError('')
    try {
      if (typeof source !== 'string') {
        if (!['image/png', 'image/jpeg', 'image/webp', 'image/avif', 'image/gif'].includes(source.type))
          throw new Error('请选择 PNG、JPG、WebP、AVIF 或 GIF 图片')
        if (source.size > 16 * 1024 * 1024) throw new Error('图片过大，请使用 16 MB 以内的图片')
      }
      const result = await colorsFromImage(source)
      if (sequence.current !== current) return
      if (objectUrl.current) URL.revokeObjectURL(objectUrl.current)
      objectUrl.current = typeof source === 'string' ? '' : URL.createObjectURL(source)
      select(typeof source === 'string' ? source : objectUrl.current)
      update(result[0])
      setPicked(result)
    } catch (error) {
      if (sequence.current === current)
        setError(
          error instanceof Error && !(error instanceof DOMException)
            ? error.message
            : '无法读取这张图片，请换一张重试',
        )
    } finally {
      if (sequence.current === current) setBusy(false)
    }
  }
  const reset = () => {
    sequence.current++
    patch(defaults)
    setPicked([])
    select('')
    setError('')
    setColor(defaults.seed)
    setBusy(false)
    toast('已恢复默认主题')
  }
  const copy = async () => {
    const result = await copyText(prefs.seed)
    if (result) {
      setCopied(true)
      clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setCopied(false), 1700)
    } else {
      colorBox.current?.select()
      setError('已选中色值，请手动复制')
    }
  }
  return (
    <Sheet
      open
      onOpenChange={(v) => {
        if (!v) close()
      }}
      side="right"
      title="主题设置"
      className="studio"
      footer={
        <>
          <Button variant="ghost" size="sm" intent="neutral" leading={<RotateCcw />} onClick={reset}>
            重置
          </Button>
          <Button
            variant="outline"
            intent="neutral"
            leading={<Download />}
            onClick={() => downloadFile('luma-theme.css', themeCSS(theme))}
          >
            导出 CSS
          </Button>
          <Button onClick={close}>完成</Button>
        </>
      }
    >
      <section className="studio-group">
        <div className="studio-section">
          <h3>主题色</h3>
          <Swatches
            prefs={prefs}
            patch={(change) => {
              setError('')
              patch(change)
            }}
          />
        </div>
        <div className="color-tools">
          <label className="color-picker" style={{ background: prefs.seed }}>
            <input
              type="color"
              aria-label="选择自定义主题色"
              value={prefs.seed}
              onChange={(e) => update(e.target.value)}
            />
            <Pipette color={checkColor(prefs.seed)} />
          </label>
          <input
            className="color-text"
            aria-label="十六进制主题色"
            ref={colorBox}
            value={color.toUpperCase()}
            spellCheck={false}
            autoComplete="off"
            maxLength={7}
            onChange={(e) => {
              setColor(e.target.value)
              setError('')
              if (/^#?[0-9a-fA-F]{6}$/.test(e.target.value)) update(e.target.value)
            }}
            onBlur={(e) => {
              if (color !== prefs.seed) update(e.target.value)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                update(color)
                e.currentTarget.blur()
              }
            }}
          />
          <IconButton aria-label="复制种子色" variant="ghost" size="sm" onClick={copy}>
            {copied ? <Check /> : <Copy />}
          </IconButton>
        </div>
        <div className="seed-pair">
          <div style={{ background: 'var(--lu-primary)', color: 'var(--lu-on-primary)' }}>
            <span>主色</span>
            <b>{theme.colors.primary.toUpperCase()}</b>
          </div>
          <div style={{ background: 'var(--lu-primary-soft)', color: 'var(--lu-primary-ink)' }}>
            <span>柔和底色</span>
            <b>{theme.colors['primary-soft'].toUpperCase()}</b>
          </div>
          <div style={{ background: 'var(--lu-tertiary-soft)', color: 'var(--lu-tertiary)' }}>
            <span>点缀色</span>
            <b>{theme.colors.tertiary.toUpperCase()}</b>
          </div>
        </div>
      </section>
      <section className="studio-group">
        <div className="studio-section">
          <h3>从图片取色</h3>
          <span className="extract-note">
            <CircleCheck />
            本地处理
          </span>
        </div>
        <div
          className="seed-wallpapers"
          data-drag={drag}
          aria-busy={busy}
          onDragOver={(e) => {
            e.preventDefault()
            setDrag(true)
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDrag(false)
          }}
          onDrop={(e) => {
            e.preventDefault()
            setDrag(false)
            const img = e.dataTransfer.files[0]
            if (img) void pick(img)
          }}
        >
          {wallpapers.map((img) => (
            <button
              type="button"
              key={img.src}
              onClick={() => void pick(img.src)}
              title={img.alt}
              aria-pressed={img.src === src}
              aria-label={'从' + img.alt + '取色'}
            >
              <img src={img.src} alt="" />
            </button>
          ))}
          <button
            type="button"
            className="file-trigger"
            aria-label="上传本地图片取色"
            title="上传或拖入图片"
            onClick={() => file.current?.click()}
            aria-pressed={!!src && src === objectUrl.current}
          >
            {objectUrl.current && src === objectUrl.current ? <img src={src} alt="" /> : <ImagePlus />}
          </button>
          <input
            type="file"
            hidden
            accept="image/png,image/jpeg,image/webp,image/avif,image/gif"
            ref={file}
            onChange={(e) => {
              const img = e.currentTarget.files?.[0]
              if (img) void pick(img)
              e.currentTarget.value = ''
            }}
          />
        </div>
        {busy ? (
          <p className="extract-note" role="status">
            正在提取主题色…
          </p>
        ) : (
          picked.length > 0 && (
            <div className="picked">
              <span>提取的颜色</span>
              <div className="swatches">
                {picked.map((seed) => (
                  <button
                    key={seed}
                    type="button"
                    className="swatch"
                    style={swatchStyle(seed, theme.colors.surface)}
                    onClick={() => update(seed)}
                    aria-pressed={prefs.seed === seed}
                    title={seed}
                    aria-label={'应用 ' + seed}
                  >
                    {prefs.seed === seed && <Check />}
                  </button>
                ))}
              </div>
            </div>
          )
        )}
        {error && (
          <p className="extract-error" role="alert">
            {error}
          </p>
        )}
      </section>
      <section className="studio-group">
        <div className="studio-section">
          <h3>外观</h3>
        </div>
        <Segmented<ThemeMode>
          aria-label="外观"
          value={prefs.mode}
          onValueChange={(mode) => patch({ mode })}
          options={[
            { value: 'light', label: '浅色', icon: <Sun /> },
            { value: 'dark', label: '深色', icon: <Moon /> },
            { value: 'system', label: '系统', icon: <Monitor /> },
          ]}
        />
        <div className="studio-section">
          <h3>圆角</h3>
        </div>
        <Segmented<Radius>
          aria-label="圆角"
          value={prefs.radius}
          onValueChange={(radius) => patch({ radius })}
          options={[
            { value: 'compact', label: '紧凑' },
            { value: 'regular', label: '标准' },
            { value: 'rounded', label: '圆润' },
          ]}
        />
      </section>
      <section className="studio-group switches">
        <div>
          <span>增强对比度</span>
          <Switch
            aria-label="增强对比度"
            checked={prefs.contrast === 'high'}
            onCheckedChange={(v) => patch({ contrast: v ? 'high' : 'standard' })}
          />
        </div>
        <div>
          <span>降低透明度</span>
          <Switch
            aria-label="降低透明度"
            checked={prefs.transparency === 'reduced'}
            onCheckedChange={(v) => patch({ transparency: v ? 'reduced' : 'auto' })}
          />
        </div>
        <div>
          <span>减少动态效果</span>
          <Switch
            aria-label="减少动态效果"
            checked={prefs.motion === 'reduced'}
            onCheckedChange={(v) => patch({ motion: v ? 'reduced' : 'auto' })}
          />
        </div>
      </section>
    </Sheet>
  )
}
