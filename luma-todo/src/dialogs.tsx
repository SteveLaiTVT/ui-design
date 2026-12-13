import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  ChevronRight,
  Check,
  PenLine,
  Search,
  Sun,
  Moon,
  Monitor,
  Copy,
  Download,
  PlugZap,
  HardDrive,
  FileCode2,
  Archive,
  ShieldCheck,
} from 'lucide-react'
import type { Board, Pending, Task } from './state'
import { person, status, progressLine, collaborators, Issue } from './state'
import { Modal, Picture, words, taskLabel } from './parts'
import { openPath } from './data'
import type { Cap, Space } from './data'

export function Decision({
  item,
  close,
  send,
  detail,
  demo,
}: {
  item: Pending
  close: () => void
  send: (text: string) => Promise<void>
  detail: () => void
  demo: boolean
}) {
  const q = item.question
  const [choice, change] = useState(() => q.options.findIndex((o) => o.recommended))
  const [note, setNote] = useState('')
  const [sending, loading] = useState(false)
  const [error, warn] = useState('')
  const ref = useRef<HTMLTextAreaElement>(null)
  const own = choice === q.options.length
  const text = own ? note.trim() : q.options[choice]?.label
  async function confirm() {
    if (sending || !text) return
    loading(true)
    warn('')
    try {
      await send(text)
    } catch (e) {
      warn(e instanceof Issue ? e.message : '没有收到确认，请检查连接后查看最新进展。')
      loading(false)
    }
  }
  return (
    <Modal
      title="待我处理"
      close={() => {
        if (!sending) close()
      }}
      kind="choice-modal"
    >
      <div className="modal-body">
        <button className="mini-task" onClick={detail} disabled={sending}>
          <Picture icon={item.task.icon} />
          {item.task.title}
          <ChevronRight />
        </button>
        <h2 className="ask-title">{q.title}</h2>
        <p className="context">{q.context}</p>
        <fieldset className="options" disabled={sending}>
          <legend className="sr">你的选择</legend>
          {q.options.map((o, i) => (
            <label key={i} className={'option ' + (i === choice ? 'picked' : '')}>
              <input type="radio" name="option" checked={choice === i} onChange={() => change(i)} />
              <span className="radio">{i === choice && <Check />}</span>
              <span className="option-copy">
                <b>
                  {o.label}
                  {o.recommended && <small>推荐</small>}
                </b>
                {o.detail && <span>{o.detail}</span>}
              </span>
            </label>
          ))}
          {own ? (
            <label className="write">
              <span>
                <PenLine />
                我的想法
              </span>
              <textarea
                ref={ref}
                value={note}
                maxLength={800}
                onChange={(e) => setNote(e.target.value)}
                placeholder="告诉助手你的偏好或需要调整的地方"
                rows={3}
              />
            </label>
          ) : (
            <button
              className="text-button write-ask"
              onClick={() => {
                change(q.options.length)
                requestAnimationFrame(() => ref.current?.focus())
              }}
            >
              <PenLine />
              我有别的想法
            </button>
          )}
        </fieldset>
        <p className="small-print">
          {demo
            ? '示例回复只保存在此设备上，不会产生真实预订。'
            : '回复将写入这个任务，协作助手可以继续处理。'}
        </p>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </div>
      <div className="dialog-foot">
        <button disabled={sending} className="soft-button" onClick={close}>
          稍后再看
        </button>
        <button className="primary-button" disabled={sending || !text} onClick={confirm}>
          {sending ? '正在记录…' : own ? '确认回复' : '确认选择'}
          {!sending && <Check />}
        </button>
      </div>
    </Modal>
  )
}
export function SearchBox({ b, close, show }: { b: Board; close: () => void; show: (t: Task) => void }) {
  const [term, search] = useState('')
  const [pos, setPos] = useState(0)
  const parts = term.toLocaleLowerCase().trim().split(/\s+/)
  const hasPart = (text: string) => parts.some((word) => word && text.toLocaleLowerCase().includes(word))
  const searchInfo = (t: Task) => {
    const line = progressLine(t)
    if (!term.trim() || hasPart(t.title) || hasPart(line)) return line
    const team = collaborators(t)
      .map((i) => person(b, i)?.name)
      .find((n) => n && hasPart(n))
    if (team) return team + ' · ' + line
    for (const s of t.steps) {
      if (hasPart(s.title)) return s.title + ' · ' + words[s.state]
      if (hasPart(s.note)) return s.title + ' · ' + s.note
      if (s.question && hasPart(s.question.title)) return s.question.title
      const match = s.answers.find((v) => hasPart(v.text) || hasPart(v.question.title))
      if (match) return match.question.title + ' · ' + match.text
    }
    const note = t.updates?.find((v) => hasPart(v.text))
    if (note) return '补充 · ' + note.text
    return hasPart(t.goal) ? t.goal : line
  }
  const matches = b.tasks.filter((t) => {
    const content = [
      t.title,
      t.goal,
      ...(t.updates || []).map((x) => x.text),
      taskLabel(t),
      ...collaborators(t).map((i) => person(b, i)?.name),
      ...t.steps.flatMap((s) => [
        s.title,
        s.note,
        s.question?.title,
        ...s.answers.flatMap((v) => [v.text, v.question.title]),
      ]),
    ]
      .join(' ')
      .toLocaleLowerCase()
    return parts.every((part) => content.includes(part))
  })
  const results = matches.slice(0, 75)
  const id = 'res-' + (results[pos]?.id || 'empty')
  useEffect(() => {
    document.getElementById(id)?.scrollIntoView({ block: 'nearest' })
  }, [id])
  useEffect(() => {
    if (pos > 0 && !results[pos]) setPos(0)
  }, [pos, results.length])
  return (
    <Modal close={close} title="搜索任务" kind="search-modal">
      <div className="modal-body">
        <label className="finder">
          <Search />
          <input
            data-focus
            type="search"
            autoComplete="off"
            placeholder="任务、步骤或助手"
            aria-label="搜索任务、步骤或助手"
            value={term}
            onChange={(e) => {
              setPos(0)
              search(e.target.value)
            }}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing || e.keyCode === 229) return
              if (e.key === 'Enter' && results[pos]) {
                e.preventDefault()
                e.stopPropagation()
                show(results[pos])
              }
              if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault()
                setPos((o) =>
                  Math.min(
                    Math.max(0, results.length - 1),
                    Math.max(0, o + (e.key === 'ArrowDown' ? 1 : -1)),
                  ),
                )
              }
            }}
          />
        </label>
        <p className="search-count" aria-live="polite">
          {term ? '找到 ' + matches.length + ' 项任务' : '全部任务'}
          {matches.length > 75 && ' · 显示前 75 项'}
        </p>
        {results.map((t, i) => (
          <button
            id={'res-' + t.id}
            key={t.id}
            className={'result ' + (i === pos ? 'highlight' : '')}
            onMouseMove={() => setPos(i)}
            onClick={() => show(t)}
          >
            <Picture icon={t.icon} />
            <span>
              <b>{t.title}</b>
              <small>{searchInfo(t)}</small>
            </span>
            <span className={'phase ' + status(t)}>{taskLabel(t)}</span>
          </button>
        ))}
        {!results.length && (
          <div className="no-results">
            {!term ? '这里还没有任务' : '没有找到相关任务，换个关键词试试。'}
          </div>
        )}
      </div>
    </Modal>
  )
}
export type Preferences = {
  mode: 'light' | 'dark' | 'system'
  seed: string
  solid: boolean
  reduced: boolean
  quiet: boolean
}
export const defaults: Preferences = {
  mode: 'system',
  seed: '#2963ed',
  solid: false,
  reduced: false,
  quiet: false,
}
export function Appearance({
  prefs,
  pick,
  close,
}: {
  prefs: Preferences
  pick: (p: Preferences) => void
  close: () => void
}) {
  return (
    <Modal title="外观" close={close} kind="appearance">
      <div className="modal-body">
        <div className="appearance-sky" data-quiet={prefs.quiet}>
          <span className="glass">Luma</span>
        </div>
        <section className="option-box">
          <h3>明暗模式</h3>
          <div className="mode-picks">
            {(
              [
                ['system', '跟随系统', Monitor],
                ['light', '浅色', Sun],
                ['dark', '深色', Moon],
              ] as const
            ).map(([k, n, I]) => (
              <button aria-pressed={prefs.mode === k} key={k} onClick={() => pick({ ...prefs, mode: k })}>
                <I />
                {n}
              </button>
            ))}
          </div>
        </section>
        <section className="option-box">
          <h3>主题色</h3>
          <div className="color-picks">
            {[
              ['#6755f5', '鸢尾紫'],
              ['#2963ed', '晴空蓝'],
              ['#008678', '湖水绿'],
              ['#bd5525', '落日橙'],
              ['#c64376', '蔷薇粉'],
            ].map(([color, n]) => (
              <button
                key={color}
                title={n}
                aria-label={n}
                onClick={() => pick({ ...prefs, seed: color })}
                aria-pressed={prefs.seed === color}
                style={{ background: color, color }}
              >
                {prefs.seed === color && <Check />}
              </button>
            ))}
          </div>
        </section>
        {(
          [
            ['quiet', '隐藏插画'],
            ['solid', '降低透明度'],
            ['reduced', '减少动效'],
          ] as const
        ).map(([key, label]) => (
          <button
            className="toggle-setting"
            role="switch"
            aria-checked={prefs[key]}
            key={key}
            onClick={() => pick({ ...prefs, [key]: !prefs[key] })}
          >
            {label}
            <span />
          </button>
        ))}
        <button className="text-button restore" onClick={() => pick(defaults)}>
          恢复默认外观
        </button>
      </div>
    </Modal>
  )
}
async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const el = document.createElement('textarea')
    el.value = text
    el.style.cssText = 'position:fixed;left:0;top:0;opacity:.01'
    const focus = document.activeElement
    const parent = document.querySelector('dialog[open]') || document.body
    parent.appendChild(el)
    el.select()
    let ok = false
    try {
      ok = document.execCommand('copy')
    } catch {}
    el.remove()
    if (focus instanceof HTMLElement) focus.focus()
    return ok
  }
}
function Config({ value, title }: { value: string; title: string }) {
  const [copied, done] = useState('')
  return (
    <div className="config">
      <div>
        <b>{title}</b>
        <button
          className="text-button"
          onClick={async () => {
            const ok = await copy(value)
            done(ok ? '已复制' : '请手动复制')
          }}
        >
          {copied === '已复制' ? <Check /> : <Copy />}
          {copied || '复制'}
        </button>
      </div>
      <pre tabIndex={0}>{value}</pre>
    </div>
  )
}
export function ConnectionBox({
  cap,
  space,
  close,
  open,
  people,
}: {
  cap: Cap
  space: Space
  close: () => void
  open: () => void
  people: number
}) {
  const connected = cap.mode !== 'offline'
  const local = cap.mode === 'local'
  return (
    <Modal title="接入助手" close={close} kind="connection-modal">
      <div className="modal-body">
        <div className="callout">
          <span>
            <PlugZap />
          </span>
          <div>
            <h3>{local ? '本机共享空间' : connected ? '私有共享空间' : '让助手共用一份任务列表'}</h3>
            <p>
              {connected
                ? (people ? people + ' 位助手已登记。' : '还没有助手登记。') +
                  '助手通过 MCP 认领和维护步骤，只有你能在页面答复问题。'
                : '在电脑上启动协作包，把配置交给支持 MCP 的助手。多个助手可分别更新同一任务的不同步骤。'}
            </p>
          </div>
        </div>
        {space === 'demo' && <p className="helper">示例内容与个人清单、协作空间分别保存。</p>}
        {connected ? (
          <>
            {cap.config && <Config title="MCP 客户端配置" value={cap.config} />}
            {cap.url && <Config title="MCP 地址" value={cap.url} />}
            {!local && (
              <p className="helper">
                请使用有权访问这个私有空间的客户端。若客户端不能登录，可使用本地协作包。
              </p>
            )}
            <Config
              title="交给助手的说明"
              value="使用 Luma MCP。先用 team_join 登记固定的助手标识和分工。通过 work_queue 查看待处理的步骤，task_get 核对更新、用户补充和回复。只认领已委托的步骤，完成后写明结果。外部等待请写出恢复条件。仅当缺少本人偏好或授权时调用 ask_user。不得代替本人回复。"
            />
            {space === 'demo' && (
              <button className="primary-button full" onClick={open}>
                打开协作空间
                <ArrowRight />
              </button>
            )}
          </>
        ) : (
          <>
            <ol className="guide">
              <li>下载并解压协作包。使用 Node.js 22.13 或更高版本。</li>
              <li>
                在解压目录运行 <code>node luma.mjs</code>，打开终端显示的本机地址。
              </li>
              <li>在本机页面复制配置，添加到每位助手的 MCP 客户端。</li>
            </ol>
          </>
        )}
        <a
          className={connected ? 'download-line' : 'primary-button full'}
          href={openPath('Luma-Todo.zip')}
          download="Luma-Todo.zip"
        >
          <Download />
          下载本地协作包
        </a>
        <div className="privacy">
          <ShieldCheck />
          <span>
            {local ? '本机数据只保存在这台电脑上。' : '本地协作包使用独立的本机存储。'}
            只接入你信任的助手，所有参与者都能读取任务和你的回复。
          </span>
        </div>
      </div>
    </Modal>
  )
}
export function Files({ close, cap }: { close: () => void; cap: Cap }) {
  const local = cap.mode === 'local' || (window.__FRAME_URL__ || location.href).startsWith('file:')
  return (
    <Modal title="保存与下载" close={close} kind="files-modal">
      <div className="modal-body">
        <p className="helper">下载文件含示例内容，不含你的私有任务。</p>
        {(
          [
            ['Luma-Todo.html', '单文件 HTML', '离线打开，使用个人清单和多端预览', FileCode2],
            ['Luma-Todo.zip', '本地协作包', '含独立页面、MCP 服务和接入说明', HardDrive],
            ['Luma-Todo-Classic.zip', 'Luma Todo 经典版', '原版页面与对应的协作包', Archive],
            ['Luma-Design.zip', '三套 UI 合集', '组件库、多端布局及 Todo 的两种外观', Archive],
          ] as const
        ).map(([file, label, desc, I]) => (
          <a key={file} href={openPath(file)} download={file} className="file-line">
            <span>
              <I />
            </span>
            <span>
              <b>{label}</b>
              <small>{desc}</small>
            </span>
            <Download />
          </a>
        ))}
        <a
          className="download-line"
          href={openPath('Luma-Todo-Classic.html')}
          target="_blank"
          rel="noopener noreferrer"
        >
          下载经典版 HTML
          <ArrowRight />
        </a>
        {local && <p className="helper">需要联网才能从 GitHub 下载发布包。</p>}
      </div>
    </Modal>
  )
}
