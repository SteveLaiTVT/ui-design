import { useEffect, useMemo, useRef, useState } from 'react'
import { Braces, Check, Code2, LayoutGrid, Link, RotateCcw, TableProperties } from 'lucide-react'
import { Dialog, Switch, useLuma, useToast } from '../lib'
import { artPath, closeComponent, copyText } from './utils'
import { defaults } from './catalog'
import type { components, Settings, CatalogEntry } from './catalog'
import { Sample, sampleBackground } from './Samples'
import { ArtworkDialog } from './ArtworkDialog'
import { CodeBlock } from './Code'
import { api } from './api'
import { snippet } from './snippets'

function readSettings(entry: CatalogEntry) {
  const saved = new URLSearchParams(location.hash.split('?')[1] ?? '')
  const values = defaults(entry)
  for (const c of entry.controls) {
    const v = saved.get(c.name)
    if (v != null && c.values.some((option) => option.id === v)) values[c.name] = v
  }
  return values
}
function serialize(entry: CatalogEntry, settings: Settings) {
  const params = new URLSearchParams()
  for (const c of entry.controls) {
    if (settings[c.name] !== c.initial) params.set(c.name, settings[c.name])
  }
  const query = params.toString()
  return '#/components/' + entry.id + (query ? '?' + query : '')
}
export function Inspector({ entry }: { entry: (typeof components)[number] }) {
  const theme = useLuma()
  const { toast } = useToast()
  const [settings, set] = useState(() => readSettings(entry))
  const [view, tab] = useState<'code' | 'api' | 'compare'>('code')
  const codeTab = view === 'code'
  const [dimension, compare] = useState(entry.controls[0].name)
  const axis = entry.controls.find((option) => option.name === dimension) ?? entry.controls[0]
  const container = useRef<HTMLDivElement>(null)
  const [themed, include] = useState(false)
  const [revision, reset] = useState(0)
  const [copied, mark] = useState(false)
  const timer = useRef<number>(undefined)
  const src = sampleBackground(entry.id, settings)
  const code = useMemo(
    () => snippet(entry.id, settings, themed ? theme : undefined),
    [entry, settings, themed, theme],
  )
  const initialFocus = useRef(document.activeElement as HTMLElement | null)
  useEffect(() => () => clearTimeout(timer.current), [])
  const save = (next: Settings) => {
    set(next)
    mark(false)
    history.replaceState(history.state, '', serialize(entry, next))
  }
  const share = async () => {
    if (await copyText(location.href)) {
      mark(true)
      clearTimeout(timer.current)
      timer.current = window.setTimeout(() => mark(false), 1800)
    } else toast({ intent: 'info', message: '链接已更新，请从地址栏复制' })
  }
  const hasAssets = code.includes('"/luma/')
  return (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v) closeComponent()
      }}
      size="lg"
      className="inspector"
      onCloseAutoFocus={(e) => {
        e.preventDefault()
        if (initialFocus.current?.isConnected) initialFocus.current.focus({ preventScroll: true })
      }}
      title={
        <>
          {entry.title}
          <span>{entry.id}</span>
        </>
      }
      description={entry.desc}
    >
      <div className="inspect-layout" ref={container}>
        <div
          className="live-stage"
          data-example={entry.id}
          data-photo={!!src}
          style={src ? { backgroundImage: 'url("' + src + '")' } : undefined}
        >
          <div key={revision}>
            <Sample id={entry.id} settings={settings} />
          </div>
        </div>
        <div className="knobs">
          <div className="knob-head">
            <strong>变体设置</strong>
            <ArtworkDialog entry={entry} settings={settings} />
            <button type="button" title="复制此配置的链接" onClick={share}>
              {copied ? <Check /> : <Link />}
              {copied ? '已复制' : '分享'}
            </button>
            <button
              type="button"
              onClick={() => {
                save(defaults(entry))
                reset(revision + 1)
              }}
            >
              <RotateCcw />
              重置
            </button>
          </div>
          {entry.controls.map((control) => {
            const boolean = control.values.length === 2 && control.values[0].id === 'false'
            return (
              <div key={control.name} role="group" aria-label={control.label} className="knob">
                <span>{control.label}</span>
                <div>
                  {boolean ? (
                    <Switch
                      aria-label={control.label}
                      size="sm"
                      checked={settings[control.name] === 'true'}
                      onCheckedChange={(v) => save({ ...settings, [control.name]: String(v) })}
                    />
                  ) : (
                    control.values.map((choice) => (
                      <button
                        type="button"
                        key={choice.id}
                        title={choice.id}
                        aria-pressed={settings[control.name] === choice.id}
                        onClick={() => save({ ...settings, [control.name]: choice.id })}
                      >
                        {choice.label}
                      </button>
                    ))
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
      <div className="inspect-more">
        <div className="inspector-tabs" role="group" aria-label="示例文档">
          <button aria-pressed={codeTab} type="button" onClick={() => tab('code')}>
            <Code2 />
            示例代码
          </button>
          <button aria-pressed={view === 'compare'} type="button" onClick={() => tab('compare')}>
            <LayoutGrid />
            变体对比
          </button>
          <button aria-pressed={view === 'api'} type="button" onClick={() => tab('api')}>
            <TableProperties />
            属性说明
          </button>
          {codeTab && <Switch label="带主题" size="sm" checked={themed} onCheckedChange={include} />}
        </div>
        {codeTab ? (
          <>
            <CodeBlock code={code} label={entry.id + '.tsx'} filename={entry.id + 'Example.tsx'} />
            {hasAssets && (
              <p className="asset-hint">
                图片与音频放到 public/luma 目录中。
                <a href={artPath('luma-assets.zip')} download="luma-assets.zip">
                  下载示例素材
                </a>
              </p>
            )}
          </>
        ) : view === 'compare' ? (
          <div className="matrix">
            <div className="matrix-axes" role="group" aria-label="对比维度">
              {entry.controls.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  aria-pressed={c.name === axis.name}
                  onClick={() => compare(c.name)}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <div
              className="matrix-grid"
              key={axis.name + revision}
              data-dense={[
                'Button',
                'Switch',
                'Checkbox',
                'Tag',
                'Badge',
                'Stepper',
                'Rating',
                'Dialog',
                'Toast',
                'Sheet',
                'Menu',
                'Popover',
                'Tooltip',
                'Progress',
              ].includes(entry.id)}
            >
              {axis.values.map((option) => {
                const active = settings[axis.name] === option.id
                const demo = { ...settings, [axis.name]: option.id }
                const bg = sampleBackground(entry.id, demo)
                return (
                  <section key={option.id} data-active={active}>
                    <div className="matrix-label">
                      <strong>{option.label}</strong>
                      <button
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          save(demo)
                          tab('code')
                          container.current?.parentElement?.scrollTo({ top: 0 })
                        }}
                      >
                        {active ? '当前' : '应用'}
                      </button>
                    </div>
                    <div
                      className="live-stage"
                      data-example={entry.id}
                      data-photo={!!bg}
                      style={bg ? { backgroundImage: 'url("' + bg + '")' } : undefined}
                    >
                      <div>
                        <Sample id={entry.id} settings={demo} />
                      </div>
                    </div>
                  </section>
                )
              })}
            </div>
          </div>
        ) : (
          <div className="api-wrap">
            <table className="api-table">
              <thead>
                <tr>
                  <th>属性</th>
                  <th>类型</th>
                  <th>说明</th>
                </tr>
              </thead>
              <tbody>
                {entry.controls
                  .filter(
                    (c) =>
                      [
                        'variant',
                        'size',
                        'intent',
                        'shape',
                        'side',
                        'radius',
                        'material',
                        'layout',
                      ].includes(c.name) && !api[entry.id].some((row) => row[0] === c.name),
                  )
                  .map((c) => (
                    <tr key={c.name}>
                      <td>
                        <code>{c.name}</code>
                      </td>
                      <td>
                        <code>{c.values.map((o) => o.id).join(' | ')}</code>
                      </td>
                      <td>
                        {c.label}，示例选用 {settings[c.name]}
                      </td>
                    </tr>
                  ))}
                {api[entry.id].map(([name, type, desc]) => (
                  <tr key={name}>
                    <td>
                      <code>{name}</code>
                    </td>
                    <td>
                      <code>{type}</code>
                    </td>
                    <td>{desc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="asset-hint">
              <Braces />
              更多属性与事件签名见组件包的 TypeScript 声明。
            </p>
          </div>
        )}
      </div>
    </Dialog>
  )
}
