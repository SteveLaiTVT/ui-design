import { useEffect, useState, useRef, useMemo } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import {
  Search,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  LayoutList,
  Check,
  UsersRound,
  Palette,
  RotateCcw,
  PlugZap,
  ListFilter,
  Inbox,
  CloudOff,
  ArrowRight,
  Download,
  PanelsTopLeft,
  CheckCheck,
  Layers,
  UserRound,
  FlaskConical,
  ArrowUpRight,
  MessageSquareMore,
  Menu,
  Plus,
  ArrowDownUp,
  PanelLeft,
  PanelLeftClose,
  ChevronsUpDown,
  X,
  TriangleAlert,
  Settings2,
  HardDrive,
} from 'lucide-react'
import { createTheme } from '../../luma-ui/src/lib/color'
import { person, collaborators, pending, status, isActionable, selfManaged, completeCount } from './state'
import type { Board, Task, Person, Pending, Step } from './state'
import { FaceArt, Modal, Icon, QuestionCard, Group, Row, Busy } from './parts'
import { Decision, Appearance, SearchBox, ConnectionBox, Files, defaults } from './dialogs'
import { useBoard, saved, persist, embedded, site } from './data'
import { TaskView, Editor, ComposeNote, ConfirmRemove, startDraft } from './editor'
import type { Draft } from './editor'
import { Capture, CaptureButton } from './capture'
import type { InputMode } from './capture'
import { organize } from './intake'
import type { Space } from './data'
import type { Preferences } from './dialogs'
const tabs = [
  { key: 'progress', label: '全部任务', icon: LayoutList },
  { key: 'inbox', label: '待我处理', icon: Inbox },
  { key: 'done', label: '已完成', icon: CircleCheck },
  { key: 'people', label: '协作助手', icon: UsersRound },
] as const
type Tab = (typeof tabs)[number]['key']
type Tool =
  | 'nav'
  | 'search'
  | 'looks'
  | 'link'
  | 'files'
  | 'reset'
  | 'decision'
  | 'member'
  | 'create'
  | 'capture'
  | 'edit'
  | 'remove'
  | 'message'
  | null
type Route = { tab: Tab; task: string }
type Toast = { text: string; act?: () => void; label?: string; error?: boolean }
const sorting = [
  ['normal', '默认顺序'],
  ['recent', '最近更新'],
  ['progress', '完成度从高到低'],
  ['name', '按名称'],
] as const
type Sort = (typeof sorting)[number][0]
function initialRoute(): Route {
  const [key, id] = location.hash.replace(/^#\/?/, '').split('/')
  return { tab: tabs.find((x) => x.key === key)?.key || 'progress', task: id || '' }
}
function viewport() {
  const w = innerWidth,
    h = innerHeight
  const segment = (window as Window & { viewport?: { segments?: DOMRect[] } }).viewport?.segments
  const has = segment?.length === 2
  const book = has
    ? segment[0].x !== segment[1].x
    : matchMedia('(horizontal-viewport-segments:2)').matches
  const table = has ? !book : matchMedia('(vertical-viewport-segments:2)').matches
  const posture = window.__POSTURE__ ?? (book ? 'book' : table ? 'table' : 'flat')
  const vertical = posture === 'book' && w >= 590
  const horizontal = posture === 'table' && h >= 550
  const dual = vertical || horizontal
  let split = vertical ? w / 2 - 8 : horizontal ? h / 2 - 8 : 0
  let hinge = dual ? 16 : 0
  if (has && dual) {
    const [a, b] = segment
    split = vertical ? (a.x < b.x ? a.width : b.width) : a.y < b.y ? a.height : b.height
    hinge = Math.max(0, vertical ? w - a.width - b.width : h - a.height - b.height)
  }
  return {
    w,
    h,
    dual,
    vertical,
    horizontal,
    split,
    hinge,
    mobile: !dual && w < 730,
    night: matchMedia('(prefers-color-scheme:dark)').matches,
  }
}
function useScreen() {
  const [view, set] = useState(viewport)
  useEffect(() => {
    const queries = [
      '(horizontal-viewport-segments:2)',
      '(vertical-viewport-segments:2)',
      '(prefers-color-scheme:dark)',
    ].map((q) => matchMedia(q))
    const sync = () => set(viewport())
    queries.forEach((q) => q.addEventListener('change', sync))
    window.addEventListener('resize', sync)
    return () => {
      queries.forEach((q) => q.removeEventListener('change', sync))
      window.removeEventListener('resize', sync)
    }
  }, [])
  return view
}
function MenuLine({
  children,
  icon,
  action,
  selected,
  destructive = false,
}: {
  children: ReactNode
  icon: ReactNode
  action: () => void
  selected?: boolean
  destructive?: boolean
}) {
  return (
    <button className={'menu-item' + (destructive ? ' subdued' : '')} onClick={action}>
      {icon}
      <span>{children}</span>
      {selected && <Check className="tick" />}
    </button>
  )
}
function AgentCard({
  a,
  b,
  click,
  selected = false,
}: {
  a: Person
  b: Board
  click: () => void
  selected?: boolean
}) {
  const tasks = b.tasks.filter((t) => collaborators(t).includes(a.id) && status(t) !== 'done')
  const running = tasks.filter((t) => t.steps.some((s) => s.owner === a.id && s.state === 'active'))
  return (
    <button
      data-person={a.id}
      className="agent"
      onClick={click}
      aria-current={selected ? 'true' : undefined}
    >
      <FaceArt face={a.face} />
      <span>
        <b>{a.name}</b>
        <small>{a.role}</small>
        <span className="agent-foot">
          {running.length > 0 && <i />}
          {tasks.length ? '参与 ' + tasks.length + ' 项任务' : '暂时没有任务'}
        </span>
      </span>
      <ChevronRight />
    </button>
  )
}
function AgentView({
  a,
  b,
  show,
  assign,
}: {
  a: Person
  b: Board
  show: (t: Task) => void
  assign: () => void
}) {
  const tasks = b.tasks.filter((t) => collaborators(t).includes(a.id))
  const active = tasks.filter((t) => status(t) !== 'done')
  const done = tasks.filter((t) => status(t) === 'done')
  return (
    <div className="agent-view">
      <div className="bio">
        <FaceArt face={a.face} />
        <div>
          <h2>{a.name}</h2>
          <p>{a.role}</p>
        </div>
        <button className="soft-button assign-new" onClick={assign}>
          <Plus />
          分配任务
        </button>
      </div>
      {(
        [
          ['正在参与', active],
          ['已完成', done],
        ] as const
      ).map(([title, items]) =>
        items.length ? (
          <section key={title}>
            <h3>
              {title} <small>{items.length}</small>
            </h3>
            {items.map((t) => (
              <Row key={t.id} board={b} task={t} open={() => show(t)} agent={a.id} />
            ))}
          </section>
        ) : null,
      )}
      {!tasks.length && <p className="no-results">这位助手还没有参与任务。</p>}
    </div>
  )
}

function textOf(e: unknown) {
  return e instanceof Error ? e.message : '暂时无法保存，请重试。'
}
function sortTasks(ts: Task[], order: Sort) {
  if (order === 'normal') return ts
  return [...ts].sort((a, b) =>
    order === 'recent'
      ? b.at.localeCompare(a.at)
      : order === 'name'
        ? a.title.localeCompare(b.title, 'zh-CN')
        : completeCount(b) / b.steps.length - completeCount(a) / a.steps.length,
  )
}
export function App() {
  const screen = useScreen()
  const data = useBoard()
  const { board: b, space, cap, connection, mutate } = data
  const demo = space === 'demo'
  const personal = !site && !demo
  const [{ tab, task }, route] = useState(initialRoute)
  const [prefs, style] = useState<Preferences>(() => ({ ...defaults, ...saved('luma.focus.style', {}) }))
  const [entry] = useState(() =>
    !site && !embedded ? new URL(location.href).searchParams.get('capture') : null,
  )
  const [quick, setQuick] = useState<{ mode: InputMode; previous?: Task }>(() => ({
    mode: entry === 'demo' ? 'sample' : 'text',
  }))
  const [tool, setTool] = useState<Tool>(() => (entry === 'demo' || entry === 'text' ? 'capture' : null))
  useEffect(() => {
    if (entry !== 'demo' && entry !== 'text') return
    const url = new URL(location.href)
    url.searchParams.delete('capture')
    try {
      history.replaceState(history.state, '', url)
    } catch {}
  }, [entry])
  const [captureDraft, remember] = useState('')
  const [filter, filterBy] = useState('')
  const [member, display] = useState('')
  const [item, setItem] = useState<Pending | null>(null)
  const [menu, toggle] = useState<'workspace' | 'filter' | 'sort' | null>(null)
  const [toast, tell] = useState<Toast | null>(null)
  const [sort, order] = useState<Sort>(() => saved<Sort>('luma.focus.sort', 'normal'))
  const [compact, collapse] = useState(() => saved('luma.focus.rail', false))
  const [showMore, expand] = useState(false)
  const [busy, lock] = useState(false)
  const [draft, writeDraft] = useState<Draft | null>(null)
  const [editing, start] = useState<Task | null>(null)
  const [editDraft, retainEdit] = useState<Draft | null>(null)
  const scrolling = useRef<HTMLDivElement>(null)
  const dual = screen.dual
  const mobile = screen.mobile || dual
  const narrow = screen.w < 1020
  const rail = !mobile && (compact || narrow)
  const night = prefs.mode === 'system' ? screen.night : prefs.mode === 'dark'
  const theme = useMemo(
    () =>
      createTheme({
        seed: prefs.seed,
        mode: night ? 'dark' : 'light',
        transparency: prefs.solid ? 'reduced' : 'auto',
        motion: prefs.reduced ? 'reduced' : 'auto',
      }),
    [prefs, night],
  )
  const people = b.people
  const active = b.tasks.filter((t) => status(t) !== 'done')
  const complete = b.tasks.filter((t) => status(t) === 'done').sort((a, b) => b.at.localeCompare(a.at))
  const incoming = active.filter(isActionable)
  const all = tab === 'done' ? complete : tab === 'inbox' ? incoming : active
  const who = person(b, filter)
  const team = person(b, member) || people[0]
  const filtered = sortTasks(
    who
      ? all.filter((t) => collaborators(t).includes(who.id))
      : filter === 'user'
        ? all.filter(selfManaged)
        : all,
    sort,
  )
  const questions = tab === 'progress' || tab === 'inbox' ? pending(filtered) : []
  const groups =
    tab === 'done'
      ? [{ title: '已完成的任务', items: filtered }]
      : [
          { title: '我的待办', items: filtered.filter(selfManaged) },
          { title: '待开始', items: filtered.filter((t) => status(t) === 'queued' && !selfManaged(t)) },
          { title: '进行中', items: filtered.filter((t) => status(t) === 'active') },
          { title: '等待中', items: filtered.filter((t) => status(t) === 'waiting') },
        ].filter((g) => g.items.length)
  const chosen = b.tasks.find((t) => t.id === task)
  const selected = chosen || (dual ? questions[0]?.task || groups[0]?.items[0] : undefined)
  const title =
    tab === 'progress'
      ? personal
        ? '个人清单'
        : '任务总览'
      : tab === 'inbox'
        ? '待我处理'
        : tab === 'done'
          ? '已完成'
          : '协作助手'
  const live = site && !demo
  const connected = cap.mode !== 'offline' && live
  const onlineName = site ? '协作空间' : '个人清单'
  const spaceName = demo ? '示例空间' : onlineName
  const popup = (t: Tool) => {
    toggle(null)
    setTool(t)
  }
  const close = () => {
    popup(null)
    setItem(null)
  }
  useEffect(() => {
    if (tool === 'nav' && !mobile && !narrow) close()
  }, [mobile, narrow])
  const scroll = () => {
    scrolling.current?.scrollTo({ top: 0 })
    window.scrollTo({ top: 0 })
  }
  const notify = (text: string, act?: () => void, label?: string) => tell({ text, act, label })
  const fail = (e: unknown) => tell({ text: textOf(e), error: true })
  function move(next: Route, push = false) {
    route(next)
    if (embedded) return
    try {
      const path = '#/' + next.tab + (next.task ? '/' + next.task : '')
      if (location.hash !== path)
        history[push ? 'pushState' : 'replaceState']({ task: !!next.task }, '', path)
    } catch {}
  }
  const go = (key: Tab, nextFilter = '') => {
    filterBy(nextFilter)
    display('')
    expand(false)
    close()
    move({ tab: key, task: '' })
    scroll()
  }
  const see = (t: Task) => {
    close()
    if (filter && !(filter === 'user' ? selfManaged(t) : collaborators(t).includes(filter))) filterBy('')
    move(
      {
        tab: status(t) === 'done' ? 'done' : tab === 'inbox' && isActionable(t) ? 'inbox' : 'progress',
        task: t.id,
      },
      !task && !dual,
    )
  }
  const closeTask = () => move({ tab: chosen && status(chosen) === 'done' ? 'done' : tab, task: '' })
  const ask = (p: Pending) => {
    setItem(p)
    popup('decision')
  }
  const switchSpace = (s: Space) => {
    remember('')
    data.setSpace(s)
    go('progress')
    writeDraft(null)
    tell(null)
  }
  const pick = (p: Preferences) => {
    style(p)
    persist('luma.focus.style', p)
  }
  const openMember = (a: Person) => {
    display(a.id)
    if (!dual) popup('member')
  }
  const retract = async (t: Task, s: Step) => {
    const a = s.answers.at(-1)
    if (!a) return
    try {
      const r = await mutate({
        op: 'answer_back',
        values: { task: t.id, step: s.id, rev: s.rev, questionId: a.question.id },
      })
      notify(r.stored ? '回复已撤回，可以重新选择' : '回复已撤回，仅本次打开有效')
    } catch (e) {
      if (task) closeTask()
      fail(e)
    }
  }
  const answer = async (p: Pending, text: string) => {
    if (busy) return
    lock(true)
    try {
      const result = await data.submit(p, text)
      const t = result.board.tasks.find((x) => x.id === p.task.id)!
      const s = t.steps.find((x) => x.id === p.step.id)!
      close()
      if ((tab === 'inbox' && !isActionable(t)) || (!dual && task)) move({ tab, task: '' })
      notify(
        result.stored
          ? demo
            ? '已记录选择 · 示例'
            : '已回复' + (person(b, p.question.by)?.name || '助手')
          : '已记录，仅本次打开有效',
        () => retract(t, s),
        '撤回',
      )
    } finally {
      lock(false)
    }
  }
  const tick = async (t: Task, s: Step, undo = false) => {
    try {
      const r = await mutate({ op: 'personal_tick', values: { task: t.id, step: s.id, rev: t.rev } })
      const next = r.board.tasks.find((x) => x.id === t.id)!
      const step = next.steps.find((x) => x.id === s.id)!
      if (task === t.id && (status(t) === 'done' || status(next) === 'done')) {
        move({ tab, task: '' })
      }
      if (!r.stored) notify('未能持久保存，仅本次打开有效')
      else if (undo) notify('已撤销')
      else if (status(next) === 'done' || status(t) === 'done' || !task)
        notify(
          status(next) === 'done' ? '任务已完成' : step.state === 'done' ? '步骤已完成' : '已重新打开',
          () => tick(next, step, true),
          '撤销',
        )
    } catch (e) {
      if (task) closeTask()
      fail(e)
    }
  }
  const compose = (agent?: Person) => {
    if (live && connection !== 'open') {
      notify('请先重新连接本机服务。', data.refresh, '重试')
      return
    }
    const owner = agent?.id || who?.id || (filter === 'user' ? 'user' : undefined)
    if (owner && draft) writeDraft({ ...draft, owner })
    if (agent && !draft) writeDraft(startDraft(connected, agent.id))
    start(null)
    popup('create')
  }
  const capture = (mode: InputMode, previous?: Task) => {
    if (live && connection !== 'open') {
      notify('请先重新连接本机服务。', data.refresh, '重试')
      return
    }
    setQuick({ mode, previous })
    start(null)
    popup('capture')
  }
  const captureButton = <CaptureButton activate={(mode) => capture(mode)} draft={!!captureDraft} />
  const quickSave = (t: Task) => {
    remember('')
    go('progress')
    notify(
      (demo ? '示例已记下' : '已记下') + ' · ' + t.title,
      async () => {
        try {
          await mutate({ op: 'task_remove', values: { task: t.id, rev: t.rev } })
          notify('已撤销添加')
        } catch (err) {
          fail(err)
        }
      },
      '撤销',
    )
  }
  const personalCapture = () => {
    data.setSpace('shared')
    remember('')
    writeDraft(null)
    filterBy('')
    move({ tab: 'progress', task: '' })
  }
  const edit = (t: Task) => {
    start(t)
    retainEdit(null)
    popup('edit')
  }
  const savedTask = (t: Task, stored: boolean) => {
    close()
    start(null)
    if (tool === 'create') {
      writeDraft(null)
      go('progress')
      notify(stored ? '已添加任务' : '已添加，仅本次打开有效', () => see(t), '查看')
    } else {
      if (dual || !selected) see(t)
      notify(stored ? '已保存修改' : '修改仅本次打开有效')
    }
  }
  const openNav = () => popup('nav')
  useEffect(() => {
    const root = document.documentElement
    root.style.colorScheme = night ? 'dark' : 'light'
    root.dataset.mode = night ? 'dark' : 'light'
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', night ? '#151820' : '#ffffff')
  }, [night])
  useEffect(() => {
    document.title = (chosen?.title || title) + ' · Luma Todo'
  }, [title, chosen?.title])
  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => tell(null), toast.act ? 6800 : 3000)
    return () => clearTimeout(id)
  }, [toast])
  useEffect(() => {
    const pop = () => {
      route(initialRoute())
      close()
    }
    const key = (e: KeyboardEvent) => {
      if (e.isComposing || e.keyCode === 229 || e.repeat) return
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) {
        if (menu) toggle(null)
        else if (task) closeTask()
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (!tool) popup('search')
      } else if (
        !tool &&
        !chosen &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !(e.target as HTMLElement)?.closest('textarea,input,select,[contenteditable]')
      ) {
        if (e.key.toLowerCase() === 'n') {
          e.preventDefault()
          if (e.shiftKey) compose()
          else capture('text')
        }
        if (e.key === '/') {
          e.preventDefault()
          popup('search')
        }
      }
    }
    const off = (e: Event) => {
      if (e.target instanceof Element && !e.target.closest('.pop-wrap')) toggle(null)
    }
    window.addEventListener('keydown', key)
    window.addEventListener('popstate', pop)
    document.addEventListener('pointerdown', off)
    return () => {
      window.removeEventListener('keydown', key)
      window.removeEventListener('popstate', pop)
      document.removeEventListener('pointerdown', off)
    }
  }, [tab, task, tool, menu, connection, b.version, live, draft, filter])
  useEffect(() => {
    if (
      item &&
      tool === 'decision' &&
      !busy &&
      !pending(b.tasks).some((i) => i.question.id === item.question.id && i.step.rev === item.step.rev)
    ) {
      close()
      notify('选择已经更新')
    }
  }, [b.version, tool, busy])
  useEffect(() => {
    if (!menu) return
    const pop = document.querySelector<HTMLElement>('.pop')
    const el = pop?.parentElement
    if (!pop || !el || menu === 'workspace') return
    const fit = () => {
      const box = el.getBoundingClientRect(),
        area = screen.vertical ? screen.split : innerWidth
      const bottom = screen.horizontal ? screen.split : innerHeight - (mobile ? 82 : 0)
      const above = box.top - 12,
        below = bottom - box.bottom - 12
      pop.style.maxHeight = Math.min(380, Math.max(142, above, below)) + 'px'
      pop.style.right =
        Math.min(Math.max(0, box.right - pop.offsetWidth - 10), Math.max(box.right - area + 10, 0)) + 'px'
      pop.classList.toggle('up', below < Math.min(380, pop.scrollHeight) && above > below)
    }
    fit()
    window.addEventListener('scroll', fit, true)
    return () => window.removeEventListener('scroll', fit, true)
  }, [menu, screen, mobile])
  const chooseFilter = (key: string) => {
    filterBy(key)
    toggle(null)
    closeTask()
    expand(false)
    scroll()
  }
  const navs = (bottom = false) => (
    <nav className={bottom ? 'dock-tabs' : 'links'} aria-label="主导航">
      {tabs
        .slice(0, 3)
        .filter((x) => !personal || x.key !== 'inbox')
        .map(({ key, label, icon: Pic }) => (
          <button
            key={key}
            title={label}
            aria-label={label}
            aria-description={key === 'inbox' ? incoming.length + ' 项待处理' : undefined}
            aria-current={tab === key && !who ? 'page' : undefined}
            onClick={() => go(key)}
          >
            <i>
              <Pic />
              {key === 'inbox' && incoming.length > 0 && <em />}
            </i>
            <span>{bottom && key === 'progress' ? '任务' : label}</span>
            {!bottom && key === 'inbox' && !!incoming.length && (
              <small data-count={incoming.length} aria-hidden="true" />
            )}
          </button>
        ))}
      {bottom && captureButton}
    </nav>
  )
  const spaceMenu = (
    <div className="pop-wrap profile">
      <button
        aria-label={spaceName}
        aria-expanded={menu === 'workspace'}
        title={spaceName}
        className="space-pill"
        onClick={() => toggle(menu === 'workspace' ? null : 'workspace')}
      >
        <i>{demo ? <Layers /> : site ? <UsersRound /> : <HardDrive />}</i>
        <span>{spaceName}</span>
        <ChevronsUpDown />
      </button>
      {menu === 'workspace' && (
        <div className="pop workspace-pop">
          <p>切换空间</p>
          <MenuLine
            icon={site ? <UsersRound /> : <HardDrive />}
            action={() => switchSpace('shared')}
            selected={!demo}
          >
            {onlineName}
          </MenuLine>
          <MenuLine icon={<FlaskConical />} action={() => switchSpace('demo')} selected={demo}>
            示例空间
          </MenuLine>
          <hr />
          <MenuLine icon={<Palette />} action={() => popup('looks')}>
            外观设置
          </MenuLine>
          <MenuLine icon={<Download />} action={() => popup('files')}>
            保存与下载
          </MenuLine>
          {!embedded && (
            <a className="menu-item" href="?preview=all">
              <PanelsTopLeft />
              <span>多端预览</span>
              <ArrowUpRight />
            </a>
          )}
          {demo && (
            <>
              <hr />
              <MenuLine icon={<RotateCcw />} action={() => popup('reset')}>
                恢复示例
              </MenuLine>
            </>
          )}
        </div>
      )}
    </div>
  )
  const sidebar = (slim: boolean) => (
    <aside className={'sidebar' + (slim ? ' rail' : '')} aria-label="侧栏">
      <div className="brand-row">
        <button
          className="brand"
          aria-label={slim ? '展开侧栏' : 'Luma 首页'}
          title={slim ? '展开侧栏' : 'Luma'}
          onClick={() => {
            if (!slim) go('progress')
            else if (narrow) openNav()
            else {
              collapse(false)
              persist('luma.focus.rail', false)
            }
          }}
        >
          <img src={window.__ART__.mark} alt="" width="34" height="34" />
          <span>Luma</span>
          {slim && <PanelLeft className="expand-icon" />}
        </button>
        {!slim && !mobile && tool !== 'nav' && (
          <Icon
            text="收起侧栏"
            click={() => {
              collapse(true)
              persist('luma.focus.rail', true)
            }}
          >
            <PanelLeftClose />
          </Icon>
        )}
        {!slim && tool === 'nav' && (
          <Icon text="关闭侧栏" click={close}>
            <X />
          </Icon>
        )}
      </div>
      <div className="side-content">
        {navs()}
        <div className="team-block">
          {!personal && (
            <button
              className="team-label"
              onClick={() => go('people')}
              aria-current={tab === 'people' ? 'page' : undefined}
              aria-label="协作助手"
              title="协作助手"
            >
              <UsersRound />
              <span>协作助手</span>
              <ChevronRight />
            </button>
          )}
          {people.slice(0, slim ? 5 : 8).map((a) => (
            <button
              className="team-member"
              data-assistant={a.id}
              key={a.id}
              onClick={() => go('progress', a.id)}
              aria-current={filter === a.id ? 'true' : undefined}
              title={a.name + ' · ' + a.role}
            >
              <FaceArt face={a.face} />
              <span>{a.name}</span>
              <small>{a.role}</small>
            </button>
          ))}
          {people.length > (slim ? 5 : 8) && (
            <button className="all-members" onClick={() => go('people')}>
              全部 {people.length} 位
            </button>
          )}
          <button className="plug" title="接入助手" aria-label="接入助手" onClick={() => popup('link')}>
            <span className="plug-plus">
              <Plus />
            </span>
            <span>接入助手</span>
          </button>
        </div>
      </div>
      <div className="side-bottom">
        <button
          className="settings"
          title="外观设置"
          aria-label="外观设置"
          onClick={() => popup('looks')}
        >
          <Settings2 />
          <span>外观设置</span>
        </button>
        {spaceMenu}
      </div>
    </aside>
  )

  const filterName = who?.name || (filter === 'user' ? '自己处理' : '筛选')
  const controls =
    tab === 'people' ? null : (
      <div className="controls">
        {!personal && (
          <div className="pop-wrap filter-wrap">
            <button
              className={'filter' + (filter ? ' chosen' : '')}
              title="筛选"
              aria-label="筛选"
              onClick={() => toggle(menu === 'filter' ? null : 'filter')}
              aria-expanded={menu === 'filter'}
            >
              {who ? <FaceArt face={who.face} /> : <ListFilter />}
              <span>{filterName}</span>
            </button>
            {menu === 'filter' && (
              <div className="pop filter-menu">
                <p>按负责人筛选</p>
                <MenuLine icon={<UsersRound />} selected={!filter} action={() => chooseFilter('')}>
                  所有人
                </MenuLine>
                <MenuLine
                  icon={<UserRound />}
                  selected={filter === 'user'}
                  action={() => chooseFilter('user')}
                >
                  自己处理
                </MenuLine>
                {people.map((a) => (
                  <MenuLine
                    key={a.id}
                    icon={<FaceArt face={a.face} />}
                    selected={a.id === filter}
                    action={() => chooseFilter(a.id)}
                  >
                    {a.name}
                  </MenuLine>
                ))}
              </div>
            )}
          </div>
        )}
        <div className="pop-wrap sort-wrap">
          <button
            className={'filter' + (sort !== 'normal' ? ' chosen' : '')}
            aria-expanded={menu === 'sort'}
            onClick={() => toggle(menu === 'sort' ? null : 'sort')}
            title="排序"
            aria-label="排序"
          >
            <ArrowDownUp />
            <span>排序</span>
          </button>
          {menu === 'sort' && (
            <div className="pop sort-menu">
              <p>组内排序</p>
              {sorting.map(([s, title]) => (
                <MenuLine
                  key={s}
                  icon={null}
                  selected={sort === s}
                  action={() => {
                    order(s)
                    persist('luma.focus.sort', s)
                    toggle(null)
                  }}
                >
                  {title}
                </MenuLine>
              ))}
            </div>
          )}
        </div>
      </div>
    )
  const head = (
    <header className="app-header">
      {mobile && (
        <Icon text="打开侧栏" cls="menu-toggle" click={openNav}>
          <Menu />
        </Icon>
      )}
      <div className="identity">
        <h1>{title}</h1>
        {(mobile || rail) && (
          <button
            className="tiny-space"
            title="切换空间"
            onClick={() => {
              setTool('nav')
              toggle('workspace')
            }}
          >
            {demo ? '示例' : site ? '协作' : '本地'}
          </button>
        )}
      </div>
      <div className="toolbar">
        <button
          className="find"
          aria-label="搜索任务"
          title="搜索任务"
          aria-keyshortcuts="Control+K Meta+K /"
          onClick={() => popup('search')}
        >
          <Search />
          <span>搜索任务</span>
          <kbd
            aria-hidden="true"
            data-shortcut={/Mac|iPod|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'}
          />
        </button>
        {!mobile && captureButton}
      </div>
    </header>
  )
  const noTasks = (
    <div className="empty">
      <i>
        {filter ? (
          <ListFilter />
        ) : tab === 'done' ? (
          <CircleCheck />
        ) : tab === 'inbox' ? (
          <CheckCheck />
        ) : tab === 'people' ? (
          <UsersRound />
        ) : (
          <Inbox />
        )}
      </i>
      <h2>
        {filter
          ? '没有符合条件的任务'
          : tab === 'done'
            ? '还没有已完成的任务'
            : tab === 'inbox'
              ? '暂时没有需要你处理的事'
              : tab === 'people'
                ? '还没有助手'
                : '添加第一项任务'}
      </h2>
      <p>
        {filter
          ? '清除筛选即可查看其他任务。'
          : tab === 'done'
            ? '任务完成后，可以在这里查看结果。'
            : tab === 'inbox'
              ? '新的问题和个人待办会出现在这里。'
              : tab === 'people'
                ? '使用协作包接入助手，共用一份任务列表。'
                : site
                  ? '说说你的目标，整理好就能交给助手。'
                  : '说句话或打几个字，任务会保存在此浏览器中。'}
      </p>
      {filter ? (
        <button className="soft-button" onClick={() => chooseFilter('')}>
          清除筛选
        </button>
      ) : tab === 'people' ? (
        <button className="primary-button" onClick={() => popup('link')}>
          <PlugZap />
          接入助手
        </button>
      ) : tab === 'progress' ? (
        <button className="soft-button" onClick={() => capture('text')}>
          <MessageSquareMore />
          写下第一件事
        </button>
      ) : (
        <button className="soft-button" onClick={() => go('progress')}>
          返回全部任务
          <ArrowRight />
        </button>
      )}
    </div>
  )
  const renderRows = (items: Task[]) =>
    items.map((t) => (
      <Row
        key={t.id}
        task={t}
        board={b}
        open={() => see(t)}
        selected={dual && t.id === selected?.id}
        tick={tick}
        agent={filter}
      />
    ))
  const list =
    tab === 'people' ? (
      people.length ? (
        <>
          <div className="agents">
            {people.map((a) => (
              <AgentCard
                key={a.id}
                a={a}
                b={b}
                click={() => openMember(a)}
                selected={dual && team?.id === a.id}
              />
            ))}
          </div>
          <button className="add-people" onClick={() => popup('link')}>
            <Plus />
            接入助手
          </button>
        </>
      ) : (
        noTasks
      )
    ) : (
      <>
        {filter && (
          <div className="active-filter">
            <button onClick={() => chooseFilter('')} title="清除筛选">
              {who ? <FaceArt face={who.face} /> : <UserRound />}
              <span>{filterName}</span>
              <X />
            </button>
            <span>{filtered.length} 项任务</span>
          </div>
        )}
        {!!questions.length && (
          <section className="questions" aria-label="待我处理">
            {questions.slice(0, showMore || tab === 'inbox' ? undefined : 1).map((q, i) => (
              <QuestionCard
                item={q}
                actor={person(b, q.question.by)}
                key={q.question.id}
                selected={dual && q.task.id === selected?.id}
                open={() => ask(q)}
                view={() => see(q.task)}
                reply={(text) => {
                  answer(q, text).catch(fail)
                }}
                hero={i === 0}
                quick={demo && q.task.id === 'hangzhou'}
                busy={busy}
              />
            ))}
            {questions.length > 1 && tab !== 'inbox' && (
              <button className="expose" aria-expanded={showMore} onClick={() => expand(!showMore)}>
                {showMore ? '收起其他问题' : '还有 ' + (questions.length - 1) + ' 个问题待处理'}
                <ChevronDown />
              </button>
            )}
          </section>
        )}
        {groups.map((g, i) => (
          <Group
            title={g.title}
            key={g.title + filter + tab}
            count={g.items.length}
            action={i === 0 ? controls : null}
            limit={tab === 'done' ? 12 : mobile ? 6 : 9}
          >
            {renderRows(g.items)}
          </Group>
        ))}
        {!filtered.length && noTasks}
      </>
    )
  const panel = selected ? (
    <TaskView
      key={selected.id}
      b={b}
      t={selected}
      dual={dual}
      answer={ask}
      edit={() => edit(selected)}
      clarify={() => capture('text', selected)}
      add={() => {
        start(selected)
        popup('message')
      }}
      tick={tick}
      withdraw={retract}
    />
  ) : null
  return (
    <div
      className="app"
      data-quiet={prefs.quiet}
      data-solid={prefs.solid}
      data-motion={prefs.reduced ? 'reduced' : 'auto'}
      data-geometry={
        screen.vertical ? 'book' : screen.horizontal ? 'table' : screen.mobile ? 'phone' : 'wide'
      }
      data-space={space}
      data-personal={personal}
      data-rail={rail}
      data-tab={tab}
      style={
        {
          ...theme.variables,
          '--hinge': screen.hinge + 'px',
          '--split': screen.split + 'px',
        } as CSSProperties
      }
    >
      <div className="workspace">
        {!mobile && sidebar(rail)}
        <div className="browse" ref={scrolling}>
          <main>
            {head}
            {connection === 'stale' && live && (
              <button className="offline" onClick={data.refresh}>
                <CloudOff />
                暂时断开，显示上次进展。点此重试
              </button>
            )}
            {live && connection === 'offline' ? (
              <div className="empty">
                <CloudOff />
                <h2>无法连接本机服务</h2>
                <button className="primary-button" onClick={data.refresh}>
                  重试
                </button>
              </div>
            ) : connection === 'loading' && live ? (
              <Busy />
            ) : (
              list
            )}
          </main>
        </div>
        {mobile && <div className="dock">{navs(true)}</div>}
        {dual && (
          <aside
            className="second"
            key={tab + '/' + (tab === 'people' ? team?.id : selected?.id)}
            aria-label={tab === 'people' ? '助手详情' : '任务详情'}
          >
            {tab === 'people' && team ? (
              <AgentView a={team} b={b} show={see} assign={() => compose(team)} />
            ) : (
              panel || (
                <div className="empty">
                  <MessageSquareMore />
                  选择一项任务查看进展
                </div>
              )
            )}
          </aside>
        )}
        {dual && <div className="hinge" aria-hidden="true" />}
      </div>
      {!dual && selected && !tool && (
        <Modal title="任务详情" close={closeTask} kind="task-modal">
          {panel}
        </Modal>
      )}
      {tool === 'nav' && (
        <Modal close={close} title="导航" kind="nav-modal">
          {sidebar(false)}
        </Modal>
      )}
      {tool === 'decision' && item && (
        <Decision
          item={item}
          close={close}
          send={(text) => answer(item, text)}
          detail={() => see(item.task)}
          demo={demo}
        />
      )}
      {tool === 'search' && <SearchBox b={b} close={close} show={see} />}
      {tool === 'looks' && <Appearance prefs={prefs} pick={pick} close={close} />}
      {tool === 'link' && (
        <ConnectionBox
          space={space}
          cap={cap}
          people={data.registered}
          close={close}
          open={() => switchSpace('shared')}
        />
      )}
      {tool === 'files' && <Files close={close} cap={cap} />}
      {tool === 'member' && team && (
        <Modal title="助手详情" close={close} kind="task-modal">
          <div className="modal-body">
            <AgentView a={team} b={b} show={see} assign={() => compose(team)} />
          </div>
        </Modal>
      )}
      {tool === 'reset' && (
        <Modal title="恢复示例" close={close} kind="reset-modal">
          <div className="modal-body">
            <p>还原示例任务和选项，保留你自己添加的任务。</p>
          </div>
          <div className="dialog-foot">
            <button className="soft-button" onClick={close}>
              取消
            </button>
            <button
              className="primary-button"
              onClick={async () => {
                try {
                  await data.reset()
                  go('progress')
                  notify('示例已恢复')
                } catch (e) {
                  fail(e)
                }
              }}
            >
              恢复示例
            </button>
          </div>
        </Modal>
      )}
      {tool === 'capture' && (
        <Capture
          board={b}
          mode={quick.mode}
          previous={quick.previous}
          shared={connected}
          demo={demo}
          draft={captureDraft}
          preference={filter || undefined}
          write={mutate}
          leave={(s) => {
            if (!quick.previous) remember(s)
            close()
          }}
          manual={(s) => {
            if (s.trim()) {
              const hint = organize(s.trim(), b.people)
              writeDraft({
                ...startDraft(connected, filter || undefined),
                title: hint.title,
                steps: hint.steps,
                goal: s.trim() === hint.title ? '' : s.trim(),
              })
              start(null)
              popup('create')
            } else compose()
            remember('')
          }}
          edit={edit}
          inspect={see}
          quickSave={quickSave}
          recorded={(t) => {
            if (!quick.previous) remember('')
            filterBy('')
            expand(false)
            move({ tab: 'progress', task: dual ? t.id : '' })
            scroll()
          }}
          finish={(message, t) => {
            go('progress')
            notify(message, t ? () => see(t) : undefined, t ? '查看' : undefined)
          }}
          switchPersonal={demo && !site ? personalCapture : undefined}
        />
      )}
      {(tool === 'create' || tool === 'edit') && (
        <Editor
          board={b}
          task={tool === 'edit' ? (editing ?? undefined) : undefined}
          seed={
            tool === 'edit' && editDraft
              ? editDraft
              : tool === 'create' && draft
                ? draft
                : startDraft(
                    connected,
                    filter || undefined,
                    tool === 'edit' ? (editing ?? undefined) : undefined,
                  )
          }
          demo={demo}
          online={connected}
          toPrivate={tool === 'create' && demo && !site ? personalCapture : undefined}
          write={mutate}
          done={savedTask}
          remove={
            tool === 'edit'
              ? (v) => {
                  retainEdit(v)
                  popup('remove')
                }
              : undefined
          }
          close={(v) => {
            if (tool === 'create') writeDraft(v.title || v.goal || v.steps.length ? v : null)
            close()
          }}
        />
      )}
      {tool === 'remove' && editing && (
        <ConfirmRemove
          t={editing}
          close={() => popup('edit')}
          write={mutate}
          done={() => {
            close()
            closeTask()
            notify('已删除任务')
          }}
        />
      )}
      {tool === 'message' && editing && (
        <ComposeNote
          task={editing}
          write={mutate}
          close={close}
          demo={demo}
          done={(stored) => {
            close()
            notify(stored ? '已补充说明' : '补充仅本次打开有效')
          }}
        />
      )}
      {toast && (
        <div className={'toast' + (toast.error ? ' alert' : '')} role="status">
          {toast.error ? <TriangleAlert /> : <Check />}
          <span>{toast.text}</span>
          {toast.act && (
            <button
              onClick={() => {
                tell(null)
                toast.act?.()
              }}
            >
              {toast.label}
            </button>
          )}
          <Icon text="关闭提示" click={() => tell(null)}>
            <X />
          </Icon>
        </div>
      )}
    </div>
  )
}
