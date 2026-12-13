import { useEffect, useRef, useState } from 'react'
import type { ReactNode, CSSProperties } from 'react'
import {
  X,
  Check,
  Clock3,
  MessageCircle,
  ArrowUpRight,
  FileText,
  ChevronRight,
  ChevronDown,
  ArrowRight,
  MessagesSquare,
  Layers3,
  ReceiptText,
  Plane,
  Images,
  Salad,
  Files,
  Coffee,
  Package,
  FileText as ReportIcon,
  ChartColumn,
  Presentation,
  Wallet,
  MapPin,
  ShieldCheck,
  CalendarDays,
  Mail,
  MessageCircleQuestion,
  Circle,
  CircleCheck,
  ArrowLeft,
  Ellipsis,
  LoaderCircle,
} from 'lucide-react'
import {
  person,
  completeCount,
  primary,
  status,
  progressLine,
  collaborators,
  ready,
  ownerIds,
  need,
  selfManaged,
} from './state'
import type { Face, Task, Step, Person, Board, Category, Pending, Phase } from './state'
const iconByFact = { time: CalendarDays, route: MapPin, budget: Wallet, note: ShieldCheck }
const highlights = (task: Task) =>
  task.facts?.filter((f) => !task.title.includes(f.text) || f.kind === 'note')
export function Facts({ task }: { task: Task }) {
  const items = highlights(task)
  if (!items?.length) return null
  return (
    <div className="capture-facts">
      {items.map(({ kind, text }, i) => {
        const Icon = iconByFact[kind]
        return (
          <span key={i} data-fact={kind}>
            <Icon />
            {text}
          </span>
        )
      })}
    </div>
  )
}
export const words: Record<Phase, string> = {
  active: '进行中',
  waiting: '等待中',
  decision: '待我处理',
  done: '已完成',
  queued: '待继续',
}
export function taskLabel(t: Task) {
  const phase = status(t)
  const s = primary(t)
  if (phase !== 'queued') return words[phase]
  if (selfManaged(t)) return '我的待办'
  if (!s.owner) return '待认领'
  if (!s.answers.length && !completeCount(t)) return '待开始'
  return words.queued
}
export function FaceArt({ face }: { face: Face }) {
  const ix = { bird: 0, cat: 1, sprout: 2, octopus: 3 }[face]
  return (
    <i className={'portrait ' + face} aria-hidden="true">
      <i style={{ backgroundPosition: (ix * 100) / 3 + '% 50%' }} />
    </i>
  )
}
export function Faces({ people, max = 4 }: { people: Person[]; max?: number }) {
  return (
    <span
      className="faces"
      role="img"
      title={people.map((p) => p.name).join('、')}
      aria-label={people.map((p) => p.name).join('、')}
    >
      {people.slice(0, max).map((p) => (
        <FaceArt face={p.face} key={p.id} />
      ))}
      {people.length > max && <i className="portrait more">+{people.length - max}</i>}
    </span>
  )
}
const art = {
  travel: Plane,
  photo: Images,
  food: Salad,
  document: Files,
  coffee: Coffee,
  parcel: Package,
  general: Layers3,
  report: ReportIcon,
  slides: Presentation,
  money: Wallet,
  meeting: CalendarDays,
  receipt: ReceiptText,
  letter: Mail,
  analysis: ChartColumn,
}
export function Picture({ icon }: { icon: Category }) {
  const Logo = art[icon] || Layers3
  return (
    <span className={'art ' + icon} aria-hidden="true">
      <Logo />
    </span>
  )
}
export function Icon({
  text,
  children,
  click,
  cls = '',
  expanded,
}: {
  text: string
  children: ReactNode
  click: () => void
  cls?: string
  expanded?: boolean
}) {
  return (
    <button
      type="button"
      aria-expanded={expanded}
      title={text}
      aria-label={text}
      onClick={click}
      className={'icon ' + cls}
    >
      {children}
    </button>
  )
}
export function Meter({ task, large = false }: { task: Task; large?: boolean }) {
  const count = completeCount(task)
  const total = task.steps.length
  const phase = status(task)
  return (
    <span
      className={'meter ' + (large ? 'big ' : '') + phase}
      aria-label={'已完成 ' + count + ' 步，共 ' + total + ' 步'}
      role="img"
    >
      <span className="track">
        {total > 10 ? (
          <i className="bar" style={{ '--pc': (count / total) * 100 + '%' } as CSSProperties} />
        ) : (
          task.steps.map((s, i) => <i key={s.id} className={i < count ? 'finished' : ''} />)
        )}
      </span>
      <span className="fraction">
        <b>{count}</b>
        <em>/</em>
        {total}
      </span>
    </span>
  )
}
export function PersonName({ who }: { who?: Person }) {
  return who ? (
    <span className="who">
      <FaceArt face={who.face} />
      <span>{who.name}</span>
    </span>
  ) : (
    <span className="who vacant">待认领</span>
  )
}
export function taskPeople(t: Task, b: Board) {
  const ids = ownerIds(t)
  const first = primary(t).owner
  const sorted = [
    ...new Set([
      ...(first ? [first] : []),
      ...t.steps.filter((s) => s.state === 'active').map((s) => s.owner),
      ...ids,
      ...collaborators(t),
    ]),
  ]
  return sorted.map((id) => person(b, id)).filter(Boolean) as Person[]
}
export function Row({
  task: t,
  board: b,
  open,
  selected = false,
  agent,
  tick,
}: {
  task: Task
  board: Board
  open: () => void
  selected?: boolean
  agent?: string
  tick?: (t: Task, s: Step) => void
}) {
  const team = taskPeople(t, b)
  const phase = status(t)
  const side =
    agent &&
    agent !== 'user' &&
    t.steps.find((s) => s.owner === agent && s.state !== 'done' && ready(t, s))
  const line = side ? side.question?.title || side.note || side.title : progressLine(t)
  const parallel = t.steps.filter((s) => s.state === 'active').length
  const mine = selfManaged(t)
  const done = phase === 'done'
  const check = mine && tick && t.steps.length === 1
  const simple = check && !t.checklist
  const summary =
    simple && (!t.clarify || done)
      ? t.facts
        ? highlights(t)
            ?.map((f) => f.text)
            .join(' · ')
        : t.goal !== t.title
          ? t.goal
          : ''
      : line
  return (
    <div
      className={
        'row-wrap' +
        (selected ? ' current' : '') +
        (check ? ' with-check' : '') +
        (simple ? ' simple' : '')
      }
    >
      {check && (
        <button
          type="button"
          className={'check-self' + (done ? ' checked' : '')}
          aria-label={(done ? '重新打开' : '完成') + '「' + t.title + '」'}
          onClick={() => tick(t, t.steps[0])}
        >
          {done ? <CircleCheck /> : <Circle />}
        </button>
      )}
      <button
        className={'task-row ' + phase}
        data-task={t.id}
        aria-current={selected ? 'true' : undefined}
        onClick={open}
      >
        {!check && <Picture icon={t.icon} />}
        <span className="body-copy">
          <span className="name">
            <strong>{t.title}</strong>
            {parallel > 1 && <span className="parallel">{parallel} 步并行</span>}
          </span>
          {summary && <span className="summary">{summary}</span>}
        </span>
        {!simple && (
          <>
            <span className="workers">
              {mine ? (
                <span className="vacant">我</span>
              ) : team.length === 1 ? (
                <PersonName who={team[0]} />
              ) : team.length ? (
                <Faces people={team} max={3} />
              ) : (
                <span className="vacant">待认领</span>
              )}
            </span>
            {done ? (
              <span className="finished-tag">
                <Check />
                已完成
              </span>
            ) : phase === 'decision' ? (
              <span className="decision-tag">待处理</span>
            ) : (
              <Meter task={t} />
            )}
          </>
        )}
        <ChevronRight className="next" />
      </button>
    </div>
  )
}
export function QuestionCard({
  item,
  actor,
  open,
  view,
  selected,
  reply,
  hero,
  quick,
  busy,
}: {
  item: Pending
  actor?: Person
  open: () => void
  view: () => void
  selected?: boolean
  reply: (s: string) => void
  hero: boolean
  quick: boolean
  busy: boolean
}) {
  const { task, question: q } = item
  const rec = q.options.find((o) => o.recommended)
  const direct = quick && rec && Array.from(rec.label).length <= 12
  return (
    <article
      aria-label={q.title}
      className={
        'question' + (hero ? ' hero' : '') + (hero && quick && task.icon === 'travel' ? ' express' : '')
      }
      aria-current={selected ? 'true' : undefined}
    >
      <div className="question-main">
        <div className="question-meta">
          <span className="decision-flag">
            <MessageCircleQuestion />
            待我处理
          </span>
          <i />
          <button className="q-task" onClick={view}>
            <span>{task.title}</span>
            <ChevronRight />
          </button>
          {!direct && actor && (
            <span className="ask-owner" title={actor.name}>
              <PersonName who={actor} />
              <Meter task={task} />
            </span>
          )}
        </div>
        <h2>
          <button onClick={open}>{q.title}</button>
        </h2>
        <p>{q.context}</p>
        <div className="decision-actions">
          {direct ? (
            <>
              <button
                disabled={busy}
                onClick={() => reply(rec.label)}
                className="primary-button quick-yes"
              >
                <Check />
                {rec.label}
              </button>
              <button onClick={open} disabled={busy} className="secondary-button other">
                其他选项
                <ChevronRight />
              </button>
            </>
          ) : (
            <>
              <button className="primary-button" onClick={open}>
                查看选项
                <ArrowRight />
              </button>
              <button className="secondary-button" onClick={view}>
                任务详情
              </button>
            </>
          )}
        </div>
      </div>
    </article>
  )
}
export function Group({
  title,
  count,
  children,
  action,
  limit = 7,
}: {
  title: string
  count: number
  children: ReactNode[]
  action?: ReactNode
  limit?: number
}) {
  const [open, expand] = useState(true)
  const [more, show] = useState(false)
  if (!count) return null
  return (
    <section className="group">
      <div className="section-title">
        <h2>
          <button
            className="fold-btn"
            onClick={() => expand(!open)}
            aria-expanded={open}
            aria-label={(open ? '收起' : '展开') + title + ' ' + count}
          >
            {title}
            <span>{count}</span>
            <ChevronDown />
          </button>
        </h2>
        {action}
      </div>
      {open && (
        <>
          <div className="sheet">{more ? children : children.slice(0, limit)}</div>
          {count > limit && (
            <button className="expose" aria-expanded={more} onClick={() => show(!more)}>
              {more ? '收起列表' : '查看其余 ' + (count - limit) + ' 项'}
              <ChevronDown />
            </button>
          )}
        </>
      )}
    </section>
  )
}
export function Modal({
  title,
  close,
  children,
  kind = '',
  heading,
  actions,
  back,
}: {
  title: string
  close: () => void
  children: ReactNode
  kind?: string
  heading?: ReactNode
  actions?: ReactNode
  back?: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    const last = document.activeElement
    d.showModal()
    const visual = window.visualViewport
    const layout = () => {
      if (!visual || visual.scale > 1.05) return
      const hidden = Math.max(0, window.innerHeight - visual.height - visual.offsetTop)
      d.style.setProperty('--kbd', Math.round(hidden) + 'px')
      d.style.setProperty('--vis', Math.round(visual.height) + 'px')
      if (
        hidden > 80 &&
        document.activeElement instanceof HTMLElement &&
        d.contains(document.activeElement)
      )
        document.activeElement.scrollIntoView({ block: 'nearest' })
    }
    visual?.addEventListener('resize', layout)
    visual?.addEventListener('scroll', layout)
    layout()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const id = requestAnimationFrame(() =>
      d.querySelector<HTMLElement>('[data-focus]')?.focus({ preventScroll: true }),
    )
    return () => {
      cancelAnimationFrame(id)
      visual?.removeEventListener('resize', layout)
      visual?.removeEventListener('scroll', layout)
      d.close()
      document.body.style.overflow = prev
      if (last instanceof HTMLElement) last.focus({ preventScroll: true })
    }
  }, [])
  return (
    <dialog
      ref={ref}
      className={'modal ' + kind}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="modal-surface">
        <div className="modal-head">
          {back ? (
            <Icon text="返回" click={back}>
              <ArrowLeft />
            </Icon>
          ) : null}
          <h2>{heading ?? title}</h2>
          {actions}
          <Icon text="关闭" click={close}>
            <X />
          </Icon>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function External({ href }: { href?: string }) {
  if (!href || !/^https:\/\//i.test(href)) return null
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="result-link">
      <FileText />
      打开结果
      <ArrowUpRight />
    </a>
  )
}
function StepIcon({ step: s, index }: { step: Step; index: number }) {
  return (
    <span className={'step-status ' + s.state} aria-hidden="true">
      {s.state === 'done' ? (
        <Check />
      ) : s.state === 'active' ? (
        <span className="pulse" />
      ) : s.state === 'decision' ? (
        <MessageCircle />
      ) : s.state === 'waiting' ? (
        <Clock3 />
      ) : (
        index + 1
      )}
    </span>
  )
}
export function Detail({
  task: t,
  board: b,
  answer,
  embedded = false,
  close,
  back,
}: {
  task: Task
  board: Board
  answer: (p: Pending) => void
  embedded?: boolean
  close?: () => void
  back?: () => void
}) {
  const phase = status(t)
  const team = taskPeople(t, b)
  const current = primary(t)
  const done = phase === 'done'
  const answers = t.steps
    .flatMap((s) => s.answers.map((x) => ({ ...x, step: s.title })))
    .sort((a, b) => b.at.localeCompare(a.at))
  const prefix = done ? t.steps.length : t.steps.findIndex((s) => s.state !== 'done')
  const [more, setMore] = useState(false)
  const [fullGoal, setFullGoal] = useState(false)
  const lengthy = Array.from(t.goal).length > 110 || t.goal.split('\n').length > 4
  const count = prefix > 3 && t.steps.length > 5 ? prefix : 0
  const offset = more ? 0 : count
  const unresolved = need(t)
  const stage = (s: Step) =>
    s.state === 'queued'
      ? ready(t, s)
        ? s.answers.length
          ? '待继续'
          : s.owner
            ? '下一步'
            : '待认领'
        : '未开始'
      : words[s.state]
  const show = (s: Step) => answer({ task: t, step: s, question: s.question! })
  return (
    <div className="detail-content" key={t.id}>
      <div className="detail-summary">
        {embedded && (
          <div className="inline-head">
            <span>任务详情</span>
            {close && (
              <Icon text="收起详情" click={close}>
                <X />
              </Icon>
            )}
            {back && (
              <Icon text="返回任务" click={back}>
                <ArrowLeft />
              </Icon>
            )}
          </div>
        )}
        <div className="task-heading">
          <Picture icon={t.icon} />
          <div>
            <span className={'phase ' + phase}>{taskLabel(t)}</span>
            <h2>{t.title}</h2>
          </div>
        </div>
        <Facts task={t} />
        {t.goal !== t.title && (
          <p className="goal">
            {lengthy && !fullGoal
              ? Array.from(t.goal.replace(/\s+/g, ' ')).slice(0, 79).join('') + '…'
              : t.goal}
            {lengthy && (
              <button
                aria-expanded={fullGoal}
                className="goal-toggle"
                onClick={() => setFullGoal(!fullGoal)}
              >
                {fullGoal ? '收起' : '完整目标'}
              </button>
            )}
          </p>
        )}
        {t.updates?.length ? (
          <aside className="updates">
            <h3>你的补充</h3>
            {t.updates.map((v, i) => (
              <p key={i}>{v.text}</p>
            ))}
          </aside>
        ) : null}
        {done ? (
          <section className="outcome">
            <h3>
              <Check />
              任务结果
            </h3>
            <p>{current.note}</p>
            <External href={current.link} />
          </section>
        ) : (
          <>
            {unresolved.map((s) => (
              <button className="needs-inline" key={s.id} onClick={() => show(s)}>
                {!embedded && (
                  <span>
                    <MessageCircle />
                    {person(b, s.owner)?.name}想确认
                  </span>
                )}
                <b>{s.question!.title}</b>

                <span className="inline-more">
                  查看选项
                  <ArrowRight />
                </span>
              </button>
            ))}
            {phase === 'waiting' && (
              <div className="waiting-info">
                <h3>
                  <Clock3 />
                  等待中
                </h3>
                <p>{current.note}</p>
                <span>{person(b, current.owner)?.name || '助手'}会继续跟进，你无需操作。</span>
              </div>
            )}
            {phase === 'queued' && current.answers.length > 0 && (
              <div className="waiting-info">
                <h3>
                  <Check />
                  已记录你的选择
                </h3>
                <p>{current.answers.at(-1)?.text}</p>
                <span>等待{person(b, current.owner)?.name || '助手'}继续这一步。</span>
              </div>
            )}
          </>
        )}
      </div>
      <div className="detail-work">
        <section className="steps">
          <div className="steps-title">
            <h3>任务步骤</h3>
            <Meter task={t} large />
          </div>
          <ol>
            {count > 0 && (
              <li className="fold-steps">
                <button aria-expanded={more} onClick={() => setMore(!more)}>
                  <span className="step-status done">
                    <Check />
                  </span>
                  {more
                    ? '收起已完成步骤'
                    : done
                      ? '查看全部 ' + count + ' 步结果'
                      : '前 ' + count + ' 步已完成'}
                  <ChevronDown />
                </button>
              </li>
            )}
            {t.steps.slice(offset).map((s, i) => (
              <li key={s.id} className={'step ' + s.state}>
                <StepIcon step={s} index={i + offset} />
                <div className="step-body">
                  <div className="step-line">
                    <strong>{s.title}</strong>
                    <PersonName who={person(b, s.owner)} />
                  </div>
                  {s.state === 'done' ? (
                    <details className="step-result">
                      <summary>
                        已完成
                        <ChevronDown />
                      </summary>
                      <p>{s.note}</p>
                      <External href={s.link} />
                    </details>
                  ) : s.state === 'decision' ? (
                    <button className="text-button attention" onClick={() => show(s)}>
                      查看问题 <ChevronRight />
                    </button>
                  ) : (
                    <>
                      <p className="state-line">
                        <b>{stage(s)}</b>
                        {s.note && s.note !== s.title && <span>{s.note}</span>}
                      </p>
                      {s.state === 'waiting' && s.checkAt && (
                        <p className="wait-time">
                          复查时间　
                          {new Date(s.checkAt).toLocaleString('zh-CN', {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      )}
                    </>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </section>
        {!!team.length && (
          <div className="contributors">
            <h3>参与助手</h3>
            <div>{team.length ? team.map((a) => <PersonName who={a} key={a.id} />) : '暂无'}</div>
          </div>
        )}
        {answers.length > 0 && (
          <details className="trail">
            <summary>
              <MessagesSquare />
              你的回复
              <ChevronDown />
            </summary>
            {answers.map((x) => (
              <div className="entry" key={x.question.id}>
                <b>{x.question.title}</b>
                <span>{x.text}</span>
              </div>
            ))}
          </details>
        )}
        <details className="trail">
          <summary>
            <Ellipsis />
            协作记录
            <ChevronDown />
          </summary>
          {t.history.map((e, i) => (
            <div className="entry" key={i}>
              <b>{e.by === 'user' ? '你' : person(b, e.by)?.name}</b>
              <span>{e.text}</span>
            </div>
          ))}
        </details>
      </div>
    </div>
  )
}
export function Busy() {
  return (
    <span role="status" className="loader">
      <LoaderCircle />
      正在读取任务
    </span>
  )
}
