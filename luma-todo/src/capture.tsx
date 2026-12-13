import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import {
  ArrowRight,
  ArrowUp,
  Check,
  ChevronRight,
  CircleCheck,
  CircleHelp,
  Keyboard,
  LoaderCircle,
  Mic,
  Pause,
  PencilLine,
  Play,
  Undo2,
  X,
} from 'lucide-react'
import { LiveBrief, useLiveOutline } from './live'
import { Modal, FaceArt, Facts } from './parts'
import { newId, person } from './state'
import type { Board, Task } from './state'
import type { Writer } from './editor'
import { maxInput, organize, planTask, transcriptParts } from './intake'
import type { TaskOutline } from './intake'
import { clock, joinSpeech, useDictation } from './speech'

export type InputMode = 'voice' | 'text' | 'sample'
type Screen = InputMode | 'organizing' | 'receipt'
type Receipt = { task: Task; outline: TaskOutline; stored: boolean; fallback: boolean }
type CaptureProps = {
  board: Board
  mode: InputMode
  demo: boolean
  shared: boolean
  draft: string
  previous?: Task
  preference?: string
  write: Writer
  leave: (text: string) => void
  manual: (text: string) => void
  edit: (t: Task) => void
  inspect: (t: Task) => void
  recorded: (task: Task) => void
  quickSave: (task: Task) => void
  finish: (message: string, t?: Task) => void
  switchPersonal?: () => void
}

export function VoiceMark() {
  return (
    <svg viewBox="0 0 26 26" fill="none" aria-hidden="true" className="sound-mark">
      {[7, 15, 22, 12, 17, 7].map((n, i) => (
        <rect
          key={i}
          x={1 + i * 4.3}
          y={13 - n / 2}
          width={2.6}
          height={n}
          rx="1.3"
          fill="currentColor"
        />
      ))}
    </svg>
  )
}
export function CaptureButton({ activate, draft }: { activate: (m: InputMode) => void; draft: boolean }) {
  return (
    <div role="group" aria-label="添加任务" className="capture-buttons">
      <button
        type="button"
        aria-label="说件事，语音添加任务"
        title="点一下，说件事"
        className="voice-add"
        onClick={() => activate('voice')}
      >
        <VoiceMark />
        <span>说件事</span>
      </button>
      <button
        type="button"
        aria-label="文字添加任务"
        title={draft ? '继续编辑草稿' : '直接输入文字 (N)'}
        className="type-add"
        aria-keyshortcuts="N"
        onClick={() => activate('text')}
      >
        <Keyboard />
        {draft && <i aria-label="有草稿" />}
      </button>
    </div>
  )
}

const levels = Array.from({ length: 61 }, (_, i) => {
  const n = i / 60
  const peak = (p: number, width: number) => Math.exp(-Math.pow((n - p) / width, 2))
  const curve =
    peak(0.18, 0.065) * 0.41 +
    peak(0.38, 0.067) * 0.96 +
    peak(0.57, 0.083) * 0.7 +
    peak(0.76, 0.052) * 0.59 +
    peak(0.89, 0.039) * 0.2
  return 6 + Math.round(94 * curve * (0.67 + 0.33 * Math.cos(49 * n) ** 2))
})
function Signal({ active, still }: { active: boolean; still: boolean }) {
  return (
    <div aria-hidden="true" className={'speech-signal' + (still ? ' still' : active ? ' active' : '')}>
      {levels.map((h, i) => (
        <i
          key={i}
          style={
            {
              '--height': h + '%',
              '--offset': -((i * 127) % 1300) + 'ms',
              '--tempo': 735 + ((i * 119) % 510) + 'ms',
              '--ratio': Math.round(Math.abs(i - 30) * 2.6) + '%',
            } as CSSProperties
          }
        />
      ))}
    </div>
  )
}
function Caption({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (el) el.scrollTop = el.scrollHeight
  }, [text])
  return (
    <p ref={ref} className="voice-caption" dir="auto">
      {transcriptParts(text).map((chunk, index) =>
        chunk.superseded ? (
          <del key={index}>{chunk.text}</del>
        ) : chunk.highlight ? (
          <mark key={index}>{chunk.text}</mark>
        ) : (
          chunk.text
        ),
      )}
    </p>
  )
}
const compareText = [
  '帮我给爸妈挑三款手机，',
  '预算不超过两千元，',
  '最重要的是屏幕要大、续航要好，',
  '先别买。',
]
const travelText = [
  '下周五去上海出差，',
  '从杭州坐高铁，',
  '帮我找会场附近的酒店，',
  '每晚不超过 800 元，',
  '不对，改成 600 元，',
  '先别订。',
]
function addContext(raw: string, answer: string, question?: string) {
  const text = answer.trim().replace(/[，。！？!?]+$/u, '') || answer.trim()
  if (question === '具体想让我帮你做什么？') return answer.trim()
  if (
    question === '从哪里出发？' &&
    /^[\u4e00-\u9fff]{2,6}$/u.test(text) &&
    !/[从去]|出发|乘车|坐车/.test(text)
  )
    return raw + '。从' + text + '出发'
  if (question === '目的地是哪里？' && /^[\u4e00-\u9fff]{2,6}$/u.test(text) && !/[到去]/.test(text))
    return raw + '。去' + text
  if (question === '想邀请谁参加？' && !/参会|邀请/.test(text)) return raw + '。参会人是' + text
  return joinSpeech(raw, text)
}

function Transcript({ task }: { task: Task }) {
  const lines = task.utterances ?? [task.goal]
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (el && lines.length > 1) el.scrollTop = el.scrollHeight
  }, [lines.length])
  return (
    <div className="spoken-history" role="region" ref={ref} tabIndex={0} aria-label="录入原话">
      {lines.map((line, i) => (
        <div key={i}>
          <small>{i ? '第 ' + i + ' 次补充' : '之前说过'}</small>
          <p dir="auto">{line}</p>
        </div>
      ))}
    </div>
  )
}
function Revision({
  before,
  after,
  saved = false,
}: {
  before: Task
  after: TaskOutline
  saved?: boolean
}) {
  const changes = after.facts.flatMap((f) => {
    const old = before.facts?.find((a) => a.kind === f.kind)
    if (old?.text === f.text) return []
    return [{ kind: f.kind, old: old?.text, value: f.text }]
  })
  const labels = { time: '时间', route: '行程', budget: '预算', note: '要求' }
  return (
    <div className="agent-revision" role="status">
      <img src={window.__ART__.mark} width="22" height="22" alt="Luma" />
      <div>
        {changes.length ? (
          changes.map((item, i) => (
            <p key={i}>
              {labels[item.kind]}{' '}
              {item.old && (
                <>
                  <del>{item.old}</del> →{' '}
                </>
              )}
              <strong>{item.value}</strong>
            </p>
          ))
        ) : after.title !== before.title ? (
          <p>
            {saved ? '已更新为' : '将改为'}「{after.title}」
          </p>
        ) : (
          <p>{saved ? '这句也记在同一件事里了。' : '会补在这件事里。'}</p>
        )}
      </div>
    </div>
  )
}

export function Capture({
  board,
  mode,
  demo,
  shared,
  draft,
  previous,
  preference,
  write,
  leave,
  manual,
  edit,
  inspect,
  recorded,
  quickSave,
  finish,
  switchPersonal,
}: CaptureProps) {
  const [stage, show] = useState<Screen>(mode)
  const [words, change] = useState(previous ? '' : draft)
  const [notice, warn] = useState('')
  const [working, setWorking] = useState(false)
  const [result, receive] = useState<Receipt | undefined>(() => {
    if (!previous) return
    const parsed = organize(previous.goal, board.people)
    return {
      task: previous,
      stored: true,
      fallback: false,
      outline: {
        ...parsed,
        facts: previous.facts || [],
        title: previous.title,
        steps: previous.checklist ? previous.steps.map((s) => s.title) : [],
        question: previous.clarify,
      },
    }
  })
  const [prior, setPrior] = useState<Receipt>()
  const [comparing, compare] = useState(
    () => mode === 'sample' && new URL(location.href).searchParams.get('example') === 'compare',
  )
  const tourText = comparing ? compareText : travelText
  const [sampleAt, advance] = useState(1)
  const [halted, halt] = useState(false)
  const [textFocus, focus] = useState(mode === 'text')
  const [retryScreen, retry] = useState(false)
  const [tookVoice, usedVoice] = useState(mode === 'voice')
  const writing = useRef(false)
  const alive = useRef(true)
  const current = useRef<AbortController | null>(null)
  const requestId = useRef(previous?.id || newId())
  const field = useRef<HTMLTextAreaElement>(null)
  const receipt = useRef<HTMLDivElement>(null)
  const sample = stage === 'sample'
  const isRecording = stage === 'voice'
  const ready = stage === 'receipt' && result
  const last = result?.task
  const prompt = result?.outline.question
  const continuing = last && !ready
  const title =
    stage === 'receipt'
      ? result?.stored
        ? prior
          ? '已更新'
          : '已记下'
        : '仅本次有效'
      : stage === 'organizing'
        ? '正在整理'
        : sample
          ? '语音示例'
          : stage === 'voice'
            ? '语音录入'
            : last
              ? '补充任务'
              : '告诉 Luma'
  const currentSample = tourText.slice(0, sampleAt).join('')
  const description = sample ? currentSample : words
  const currentWords = stage === 'text' || sample || isRecording ? description.trim() : ''
  const preview = useLiveOutline(
    currentWords && last ? addContext(last.goal, currentWords, prompt) : currentWords,
    board.people,
    sample,
    last && result
      ? {
          previous: result.outline,
          question: prompt,
          reply: currentWords,
          utterances: last.utterances ?? [last.goal],
        }
      : undefined,
  )
  const speech = useDictation(
    change,
    (message) => {
      warn(message)
      show('text')
      focus(false)
      retry(true)
    },
    (line) => {
      void submit(line)
    },
  )
  const paused = sample ? halted : speech.phase === 'paused'
  const finishing = speech.phase === 'ending'
  const pending = speech.phase === 'starting'
  const stale = !!last && last.rev !== board.tasks.find((t) => t.id === last.id)?.rev
  const available = last ? Math.max(0, maxInput - last.goal.length - 1) : maxInput
  const count = words.length
  const oversized = count > available
  const busy = working || finishing
  const space = demo ? '示例空间' : shared ? '协作空间' : '个人清单'
  const suggested = person(
    board,
    preference && preference !== 'user' ? preference : result?.outline.suggestedOwner,
  )
  const canDelegate =
    !!ready &&
    !prompt &&
    preference !== 'user' &&
    !!(shared || (demo && suggested)) &&
    !/我自己|我来处理|不用助手|不要交给/.test(last?.goal || '') &&
    !last?.steps.some((s) => s.state === 'done')
  const start = (text: string) => {
    if (busy) return
    warn('')
    show('voice')
    retry(false)
    usedVoice(true)
    focus(false)
    speech.begin(text)
  }
  const keyInput = (focusNow = true) => {
    const switchTo = (line: string) => {
      speech.reset()
      change(line)
      show('text')
      focus(focusNow)
      retry(false)
      usedVoice(false)
      warn('')
    }
    if (isRecording && !paused && !pending) speech.stop(switchTo)
    else switchTo(description)
  }
  const example = () => {
    if (!demo || last) return
    speech.reset()
    advance(1)
    halt(false)
    warn('')
    show('sample')
    usedVoice(false)
  }
  const beginMore = (voice: boolean) => {
    change('')
    warn('')
    retry(false)
    if (voice) start('')
    else {
      focus(true)
      show('text')
    }
  }
  const leaveNow = () => {
    if (writing.current) return
    current.current?.abort()
    speech.reset()
    leave(last ? '' : sample ? draft : words)
  }
  useLayoutEffect(() => {
    alive.current = true
    if (mode === 'voice') start(words)
    return () => {
      alive.current = false
      current.current?.abort()
    }
  }, [])
  useEffect(() => {
    if (stage === 'text' && textFocus) {
      const el = field.current
      el?.focus({ preventScroll: true })
      el?.setSelectionRange(el.value.length, el.value.length)
    }
    if (stage === 'receipt') receipt.current?.focus({ preventScroll: true })
  }, [stage, textFocus])
  useEffect(() => {
    if (!sample || halted || sampleAt >= tourText.length) return
    const id = setTimeout(() => advance((i) => Math.min(i + 1, tourText.length)), 1000)
    return () => clearTimeout(id)
  }, [sample, halted, sampleAt])

  const submit = async (line: string): Promise<void> => {
    if (writing.current || current.current || !line.trim()) return
    if (stale) {
      speech.reset()
      change(line)
      show('text')
      return
    }
    const raw = last ? addContext(last.goal, line, prompt) : line.trim()
    if (raw.length > maxInput) {
      speech.reset()
      warn('这段话有点长，请缩短到 ' + available + ' 字以内。')
      change(line)
      show('text')
      focus(true)
      return
    }
    const controller = new AbortController()
    current.current = controller
    warn('')
    speech.reset()
    change(line)
    show('organizing')
    try {
      const { outline, fallback } = await planTask(
        raw,
        board.people,
        controller.signal,
        result && last
          ? {
              previous: result.outline,
              question: prompt,
              reply: line.trim(),
              utterances: last.utterances ?? [last.goal],
            }
          : undefined,
      )
      if (!alive.current || controller.signal.aborted) return
      if (last?.steps.some((s) => s.state === 'done')) {
        outline.title = last.title
        outline.steps = last.checklist ? last.steps.map((s) => s.title) : []
      }
      writing.current = true
      setWorking(true)
      const next = await write({
        op: last ? 'task_change' : 'task_request',
        values: {
          task: requestId.current,
          rev: last?.rev,
          title: outline.title,
          goal: raw,
          owner: 'user',
          steps: outline.steps,
          clarify: outline.question,
          facts: outline.facts,
          utterances: [...(last ? (last.utterances ?? [last.goal]) : []), line.trim()],
        },
      })
      if (!alive.current) return
      const task = next.board.tasks.find((t) => t.id === requestId.current)
      if (!task) throw Error('请检查是否已加入任务。')
      if (
        !last &&
        next.stored &&
        !fallback &&
        !shared &&
        !task.clarify &&
        !task.checklist &&
        !outline.suggestedOwner &&
        outline.facts.every((f) => f.kind === 'time' && task.title.includes(f.text)) &&
        raw.length <= 24 &&
        task.title.length <= 14 &&
        raw.includes(task.title) &&
        !/提醒|闹钟|定时|[，,;；\n]/.test(raw)
      ) {
        quickSave(task)
        return
      }
      setPrior(result)
      receive({ task, stored: next.stored, fallback, outline })
      recorded(task)
      change('')
      show('receipt')
    } catch (e) {
      if (!alive.current || controller.signal.aborted) return
      warn(e instanceof Error ? e.message : '暂时无法记录，原话已保留。')
      show('text')
      focus(false)
    } finally {
      current.current = null
      writing.current = false
      if (alive.current) setWorking(false)
    }
  }
  const endSpeech = () => {
    if (busy) return
    if (sample) submit(halted ? currentSample : tourText.join(''))
    else if (paused) submit(words)
    else
      speech.stop((value) => {
        if (value.trim()) submit(value)
        else {
          show('text')
          warn('还没有听到内容。你可以再试一次，或改用文字。')
        }
      })
  }
  const updateSaved = async (action: 'remove' | 'handoff' | 'restore') => {
    if (!last || stale || writing.current) return
    setWorking(true)
    writing.current = true
    warn('')
    try {
      const taskInfo = { task: last.id, rev: last.rev }
      if (action === 'restore' && prior) {
        const t = prior.task
        const next = await write({
          op: 'task_change',
          values: {
            ...taskInfo,
            title: t.title,
            goal: t.goal,
            facts: t.facts,
            utterances: t.utterances,
            clarify: t.clarify,
            steps: t.checklist ? t.steps.map((x) => x.title) : [],
            owner: 'user',
          },
        })
        const restored = next.board.tasks.find((x) => x.id === last.id)
        if (restored) {
          receive({ ...prior, stored: next.stored, task: restored })
          setPrior(undefined)
        }
        return
      }
      if (action === 'remove') {
        await write({ op: 'task_remove', values: taskInfo })
        finish('已撤销添加')
      } else {
        const next = await write({
          op: 'task_change',
          values: {
            ...taskInfo,
            title: last.title,
            goal: last.goal,
            facts: last.facts,
            utterances: last.utterances,
            steps: last.checklist ? last.steps.map((s) => s.title) : [],
            owner: suggested?.id || null,
          },
        })
        const task = next.board.tasks.find((t) => t.id === last.id)
        finish(
          (suggested ? '已交给' + suggested.name : '已放入助手队列') +
            (next.stored ? (demo ? ' · 示例' : '') : ' · 仅本次有效'),
          task,
        )
      }
    } catch (e) {
      warn(e instanceof Error ? e.message : '任务已发生变化，请再确认一次。')
    } finally {
      writing.current = false
      if (alive.current) setWorking(false)
    }
  }
  const spaceTag =
    switchPersonal && !last && !sample ? (
      <button
        className="capture-space"
        title="切换到个人清单"
        aria-label="示例空间，切换到个人清单"
        onClick={switchPersonal}
      >
        {space}
        <ChevronRight />
      </button>
    ) : (
      <span className="capture-space">
        {space}
        {shared ? ' · 成员可见' : ''}
      </span>
    )
  let actions: ReactNode
  if (ready && (prior || (!previous && (last?.utterances?.length ?? 1) === 1)) && !stale)
    actions = (
      <button
        type="button"
        className="capture-undo"
        onClick={() => updateSaved(prior ? 'restore' : 'remove')}
        disabled={busy}
        aria-label={prior ? '撤销本次补充' : '撤销添加'}
      >
        <Undo2 />
        {prior ? '撤销本次' : '撤销'}
      </button>
    )
  else if ((sample || isRecording) && !pending)
    actions = (
      <span className={'capture-clock' + (paused ? ' stopped' : '')}>
        <i />
        {clock(sample ? sampleAt * 2 : speech.elapsed)}
      </span>
    )
  else if (stage === 'text') actions = spaceTag
  const label = sample
    ? '语音示例'
    : isRecording
      ? paused
        ? '已暂停'
        : pending
          ? '准备麦克风'
          : finishing
            ? '正在收尾'
            : 'Luma 在听'
      : title
  const head = (
    <span className="capture-heading">
      {ready ? (
        <CircleCheck className="saved-check" />
      ) : (
        <img src={window.__ART__.mark} width="26" height="26" alt="" />
      )}
      {label}
    </span>
  )
  return (
    <Modal
      title={title}
      kind={'capture-modal mode-' + stage + (continuing ? ' continuing' : '')}
      heading={head}
      actions={actions}
      close={leaveNow}
    >
      {continuing && (
        <div className="follow-context">
          <h3>{last.title}</h3>
          <Transcript task={last} />
          <div className="agent-prompt">
            <img src={window.__ART__.mark} width="21" height="21" alt="Luma" />
            {prompt || '还想补充或修改什么？'}
          </div>
        </div>
      )}
      {(isRecording || sample) && (
        <>
          <div className="capture-scroll recorder">
            {last && <small className="live-label">{paused ? '本次补充 · 已暂停' : '本次补充'}</small>}
            {description ? (
              <Caption text={description} />
            ) : (
              <div className="voice-invitation">
                <p>
                  {pending
                    ? '请允许使用麦克风'
                    : paused
                      ? '继续说，或换成打字'
                      : last
                        ? '我在听…'
                        : '想做什么，直接说。'}
                </p>
                <span>{pending ? '授权后就可以开始说话' : '说完单独说「就这些」，或点「说好了」。'}</span>
              </div>
            )}
            {preview &&
              (last ? (
                <Revision before={last} after={preview} />
              ) : (
                <LiveBrief outline={preview} raw={description} />
              ))}
            <Signal still={paused || pending || finishing} active={sample || speech.speaking} />
          </div>
          <div className="capture-bottom speak-tools">
            <div className="voice-actions">
              <button
                type="button"
                className="record-side"
                disabled={busy || pending}
                onClick={() => (sample ? halt(!halted) : paused ? start(words) : speech.stop())}
                aria-label={paused ? '继续录入' : '暂停录入'}
                title={paused ? '继续' : '暂停'}
              >
                {paused ? <Play /> : <Pause />}
              </button>
              <button
                type="button"
                className="record-commit"
                disabled={busy || pending || !description.trim()}
                onClick={endSpeech}
              >
                {finishing ? <LoaderCircle className="cap-spin" /> : <Check />}说好了
              </button>
              <button
                type="button"
                className="record-side"
                onClick={() => keyInput()}
                disabled={busy}
                aria-label="改用键盘"
                title="改用键盘"
              >
                <Keyboard />
              </button>
            </div>
            <p className="mic-note">
              {sample ? (
                <>
                  未使用麦克风
                  <button
                    className="replay"
                    onClick={() => {
                      compare(!comparing)
                      example()
                    }}
                  >
                    换个例子
                  </button>
                  <button className="replay" onClick={example}>
                    重播
                  </button>
                </>
              ) : shared ? (
                '协作成员可见 · 浏览器识别可能联网'
              ) : (
                '浏览器识别可能联网，Luma 不保存录音。'
              )}
            </p>
          </div>
        </>
      )}
      {stage === 'text' && (
        <>
          <div className="capture-scroll type-area">
            {last && <small className="live-label">本次补充</small>}
            <div className="text-well">
              <textarea
                rows={3}
                ref={field}
                data-focus={textFocus || undefined}
                enterKeyHint="send"
                aria-label={last ? '补充内容' : '想做的事'}
                autoComplete="off"
                value={words}
                onChange={(event) => {
                  change(event.target.value)
                  if (!retryScreen) warn('')
                }}
                onKeyDown={(event) => {
                  if (
                    event.key === 'Enter' &&
                    !event.shiftKey &&
                    !event.nativeEvent.isComposing &&
                    event.keyCode !== 229
                  ) {
                    event.preventDefault()
                    if (!oversized) submit(words)
                  }
                }}
                placeholder={last ? '告诉我新的要求…' : '想做什么？像平时说话一样写下来。'}
              />
              {words && (
                <button
                  aria-label="清空文字"
                  className="clear-capture"
                  onClick={() => {
                    change('')
                    field.current?.focus()
                  }}
                >
                  <X />
                </button>
              )}
            </div>
            {preview &&
              (last ? (
                <Revision before={last} after={preview} />
              ) : (
                <LiveBrief outline={preview} raw={description} />
              ))}
            {count > available - 60 && (
              <span data-over={oversized} className="capture-count">
                {count} / {available}
              </span>
            )}
            {notice && (
              <p className="cap-notice" role="status">
                <CircleHelp />
                {notice}
              </p>
            )}
            {demo && !last && !words && (
              <div className="try-line">
                <button type="button" onClick={example}>
                  <VoiceMark />
                  体验语音示例
                  <ChevronRight />
                </button>
              </div>
            )}
          </div>
          <div className="capture-bottom">
            {stale ? (
              <p className="cap-notice" role="alert">
                任务已更新，请关闭后查看最新内容。
              </p>
            ) : null}
            <div className="compose-actions">
              <button
                type="button"
                className="record-side"
                onClick={() => start(words)}
                aria-label={retryScreen ? '重试语音' : '改用语音'}
                title={retryScreen ? '重试语音' : '改用语音'}
              >
                <Mic />
              </button>
              {!last ? (
                <button className="capture-manual" onClick={() => manual(words)} type="button">
                  手动填写
                </button>
              ) : (
                <button
                  className="capture-manual"
                  onClick={() => {
                    warn('')
                    show('receipt')
                  }}
                  type="button"
                >
                  返回
                </button>
              )}
              <button
                type="button"
                className="record-commit"
                onClick={() => submit(words)}
                disabled={!words.trim() || oversized || busy || stale}
              >
                {last ? '补充' : '记下来'}
                <ArrowUp />
              </button>
            </div>
          </div>
        </>
      )}
      {stage === 'organizing' && (
        <div role="status" className="capture-scroll thinking">
          <Signal active still={false} />
          {working ? '正在保存…' : '提取重点，整理步骤…'}
        </div>
      )}
      {ready && last && (
        <>
          <div ref={receipt} className="capture-scroll capture-receipt" tabIndex={-1} aria-live="polite">
            <div className="receipt-title">
              <h3>{last.title}</h3>
              <button
                aria-label="编辑任务"
                title="编辑任务"
                onClick={() => edit(last)}
                disabled={stale || busy}
              >
                <PencilLine />
              </button>
            </div>
            {prior && (
              <div className="revised">
                <small>刚刚补充</small>
                <p>{last.utterances?.at(-1)}</p>
                <Revision before={prior.task} after={ready.outline} saved />
              </div>
            )}
            <Facts task={last} />
            {ready.outline.steps.length > 0 && (
              <ol className="receipt-steps">
                {ready.outline.steps.map((s, i) => (
                  <li key={i}>
                    <span>{i + 1}</span>
                    <div>{s}</div>
                  </li>
                ))}
              </ol>
            )}
            {last.goal !== last.title && (
              <details className="capture-original" open={!prior}>
                <summary>
                  <ChevronRight />
                  {last.utterances?.length && last.utterances.length > 1 ? '全部原话' : '录入原话'}
                </summary>
                {last.utterances && last.utterances.length > 1 ? (
                  <Transcript task={last} />
                ) : (
                  <p dir="auto">{last.goal}</p>
                )}
              </details>
            )}
            {!!prompt && !stale && (
              <div className="capture-ask">
                <div>
                  <img src={window.__ART__.mark} alt="" width="20" height="20" />
                  <b>{prompt}</b>
                </div>
                <p>这件事已保存，稍后也能在详情里补充。</p>
              </div>
            )}
            {/提醒|闹钟|定时/.test(last.goal) && (
              <p className="cap-notice">已记入清单，尚未设置系统提醒。</p>
            )}
            {ready.fallback && <p className="cap-notice">助手暂时没有响应，已用本地规则整理。</p>}
            {!ready.stored && <p className="cap-notice">浏览器限制存储，关闭页面后可能丢失。</p>}
            {notice && (
              <p role="alert" className="cap-notice">
                {notice}
              </p>
            )}
            {stale && (
              <p role="alert" className="cap-notice">
                这项任务已更新，请以清单中的最新内容为准。
              </p>
            )}
          </div>
          <div className="capture-bottom receipt-foot">
            {stale ? (
              <button className="primary-button full" onClick={leaveNow}>
                返回清单
              </button>
            ) : (
              <>
                <div className="receipt-actions">
                  {prompt ? (
                    <button type="button" className="secondary-button" onClick={leaveNow}>
                      稍后再说
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      className="secondary-button"
                      onClick={() => beginMore(tookVoice)}
                    >
                      {tookVoice ? <Mic /> : <PencilLine />}补一句
                    </button>
                  )}
                  {prompt ? (
                    <button type="button" className="record-commit" onClick={() => beginMore(tookVoice)}>
                      {tookVoice ? <Mic /> : <Keyboard />}现在补充
                    </button>
                  ) : canDelegate ? (
                    <button
                      type="button"
                      className="record-commit"
                      disabled={busy}
                      onClick={() => updateSaved('handoff')}
                    >
                      {suggested ? <FaceArt face={suggested.face} /> : <ArrowRight />}
                      <span>{suggested ? '交给' + suggested.name : '交给助手'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="record-commit"
                      disabled={busy}
                      onClick={() => inspect(last)}
                    >
                      查看任务
                      <ArrowRight />
                    </button>
                  )}
                </div>
                <div className="receipt-location">
                  {demo
                    ? canDelegate
                      ? '已存入示例空间，助手仅演示分工'
                      : '已存入示例空间'
                    : shared
                      ? '协作空间 · 成员可见'
                      : '已存入个人清单'}
                </div>
              </>
            )}
          </div>
        </>
      )}
    </Modal>
  )
}
