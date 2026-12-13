import { useEffect, useState, useMemo, useRef } from 'react'
import {
  ArrowLeft,
  Smartphone,
  Tablet,
  Columns2,
  GalleryHorizontalEnd,
  ChevronDown,
  Expand,
  Scan,
} from 'lucide-react'
import { createTheme } from '../../luma-ui/src/lib/color'
import { defaults } from './dialogs'
import type { CSSProperties } from 'react'

type Posture = 'book' | 'flat' | 'table'
type Device = { w: number; h: number; posture: Posture; label: string }
const plane = (w: number, h: number, label: string, posture: Posture = 'flat'): Device => ({
  w,
  h,
  label,
  posture,
})
const presets = {
  phone: [
    plane(320, 660, '小屏'),
    plane(360, 780, '紧凑'),
    plane(375, 812, '标准'),
    plane(390, 844, '标准'),
    plane(412, 915, '大屏'),
    plane(430, 932, '大屏'),
  ],
  fold: [
    plane(344, 882, '外屏'),
    plane(360, 860, '外屏'),
    plane(672, 806, '双页', 'book'),
    plane(720, 820, '双页', 'book'),
    plane(768, 920, '双页', 'book'),
    plane(884, 1104, '双页', 'book'),
    plane(840, 780, '悬停', 'table'),
  ],
  tablet: [
    plane(744, 1133, '小平板'),
    plane(834, 1194, '竖屏'),
    plane(1024, 1366, '竖屏'),
    plane(1194, 834, '横屏'),
    plane(1366, 1024, '横屏'),
  ],
}
type Size = keyof typeof presets
const keys = [
  ['phone', '手机', Smartphone],
  ['fold', '折叠屏', Columns2],
  ['tablet', '平板', Tablet],
  ['all', '对比', GalleryHorizontalEnd],
] as const
type Kind = (typeof keys)[number][0]
const initial = { phone: 390, fold: 720, tablet: 834 }
const nameOf = (p: Device) => p.label + '　' + p.w + ' × ' + p.h
function makeDoc(posture: Posture) {
  const code = document.getElementById('code')!.textContent!
  const styles = document.getElementById('style')!.textContent!
  return (
    '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content"><meta name="theme-color" content="#eef5ff"><style>' +
    styles +
    '</style></head><body><div id="root"></div><script>window.__INSIDE__=true;window.__FRAME_URL__=parent.location.href;window.__SERVICE__=parent.__SERVICE__;window.__HOME__=parent.__HOME__;window.__ART__=parent.__ART__;window.__POSTURE__="' +
    posture +
    '"</script><script>' +
    code +
    '</script></body></html>'
  )
}
function Viewport({ device: d, scale, title }: { device: Device; scale: number; title: string }) {
  const source = useMemo(() => makeDoc(d.posture), [d.posture])
  return (
    <div
      className={'visual-device ' + d.posture}
      style={
        {
          width: d.w * scale,
          height: d.h * scale,
          '--r': (Math.min(d.w, d.h) > 600 ? 23 : 37) * scale + 'px',
        } as CSSProperties
      }
    >
      <iframe
        title={title + '任务预览'}
        width={d.w}
        height={d.h}
        style={{ transform: 'scale(' + scale + ')' }}
        srcDoc={source}
      />
    </div>
  )
}

export function Preview() {
  const params = new URL(location.href).searchParams
  const [kind, setKind] = useState<Kind>(keys.find(([k]) => k === params.get('preview'))?.[0] || 'phone')
  const [sizes, choose] = useState(() => {
    const prefs = { ...initial }
    if (kind !== 'all' && presets[kind].some((p) => p.w === Number(params.get('w'))))
      prefs[kind] = Number(params.get('w'))
    return prefs
  })
  const [actual, zoom] = useState(false)
  const [viewport, set] = useState({ w: innerWidth, h: innerHeight - 150 })
  const stage = useRef<HTMLDivElement>(null)
  const theme = useMemo(() => createTheme({ seed: defaults.seed, mode: 'light' }), [])
  const getDevice = (k: Size) => presets[k].find((p) => p.w === sizes[k])!
  const all = kind === 'all'
  const d = all ? null : getDevice(kind)
  const viewMode = (k: Kind) => {
    zoom(false)
    setKind(k)
  }
  const long = viewport.w < 952
  const fit = (device: Device) => {
    if (actual && !all) return 1
    const width = all && !long ? viewport.w * (device.w < 600 ? 0.235 : 0.382) : viewport.w
    const freeHeight = all && !long ? viewport.h - 44 : viewport.h
    return Math.max(0.1, Math.min(1, (width - 44) / device.w, (freeHeight - 40) / device.h))
  }
  useEffect(() => {
    const node = stage.current!
    const calc = () => set({ w: node.clientWidth, h: node.clientHeight })
    const r = new ResizeObserver(calc)
    r.observe(node)
    calc()
    return () => r.disconnect()
  }, [])
  useEffect(() => {
    const u = new URL(location.href)
    u.searchParams.set('preview', kind)
    if (d) u.searchParams.set('w', String(d.w))
    else u.searchParams.delete('w')
    try {
      history.replaceState(null, '', u.href)
    } catch {}
    document.title = keys.find(([key]) => key === kind)![1] + '预览 · Luma Todo'
    stage.current?.scrollTo({ left: 0, top: 0 })
  }, [kind, d?.w, actual])
  const backUrl = new URL(location.href)
  backUrl.searchParams.delete('preview')
  backUrl.searchParams.delete('w')
  return (
    <div className="preview-shell" style={theme.variables as CSSProperties}>
      <header className="lab-head">
        <a href={backUrl.href} className="back-link" title="返回任务">
          <ArrowLeft />
          <img src={window.__ART__.mark} width="28" height="28" alt="" />
          <span>Luma Todo</span>
        </a>
        <nav className="lab-switch" aria-label="设备类型">
          {keys.map(([k, label, I]) => (
            <button key={k} aria-pressed={k === kind} onClick={() => viewMode(k)}>
              <I />
              {label}
            </button>
          ))}
        </nav>
        <span className="lab-title">多端预览</span>
      </header>
      {d && kind !== 'all' && (
        <div className="lab-tools">
          <label className="device-list">
            <select
              aria-label="设备尺寸"
              value={sizes[kind]}
              onChange={(e) => {
                choose({ ...sizes, [kind]: Number(e.target.value) })
                zoom(false)
              }}
            >
              {presets[kind].map((s) => (
                <option value={s.w} key={s.w}>
                  {nameOf(s)}
                </option>
              ))}
            </select>
            <ChevronDown />
          </label>
          <i />
          <button
            aria-label="原始尺寸"
            aria-pressed={actual}
            onClick={() => zoom(!actual)}
            title={actual ? '缩放以适应' : '以 1:1 显示'}
          >
            {actual ? <Scan /> : <Expand />}
            {actual ? '适应窗口' : Math.round(fit(d) * 100) + '%'}
          </button>
        </div>
      )}
      <div ref={stage} className={'lab-stage' + (all ? ' compare' : '') + (long ? ' stack' : '')}>
        {all
          ? keys.slice(0, 3).map(([k, label]) => {
              const dev = getDevice(k as Size)
              return (
                <section className="device-cell" key={k}>
                  <button onClick={() => viewMode(k)}>
                    {label}{' '}
                    <span>
                      {dev.w} × {dev.h}
                    </span>
                    <Expand />
                  </button>
                  <Viewport title={label} device={dev} scale={fit(dev)} />
                </section>
              )
            })
          : d && <Viewport title={keys.find(([k]) => k === kind)![1]} device={d} scale={fit(d)} />}
      </div>
    </div>
  )
}
