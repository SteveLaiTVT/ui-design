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
} from 'lucide-react'
import { createTheme } from '../../../luma-ui/src/lib/color'
import { person, collaborators, need, pending, status } from './state'
import type { Board, Task, Person, Pending } from './state'
import { Faces, FaceArt, Modal, Detail, Icon, QuestionCard, Group, Row, Busy } from './parts'
import { Decision, Appearance, SearchBox, ConnectionBox, Files, defaults } from './dialogs'
import { useBoard, saved, persist, embedded } from './data'
import type { Space } from './data'
import type { Preferences } from './dialogs'
const tabs = [
  { key: 'progress', label: '进展', icon: LayoutList },
  { key: 'done', label: '已完成', icon: CircleCheck },
  { key: 'people', label: '助手', icon: UsersRound },
] as const
type Tab = (typeof tabs)[number]['key']
type Tool = 'search' | 'looks' | 'link' | 'files' | 'reset' | 'decision' | 'member' | null
type Route = { tab: Tab; task: string }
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
function Navigation({ tab, go, number }: { tab: Tab; go: (tab: Tab) => void; number: number }) {
  return (
    <nav className="tabs glass" aria-label="主导航">
      {tabs.map(({ label, key, icon: Pic }) => (
        <button key={key} aria-current={tab === key ? 'page' : undefined} onClick={() => go(key)}>
          <i>
            <Pic />
            {key === 'progress' && number > 0 && tab !== 'progress' && <span />}
          </i>
          {label}
        </button>
      ))}
    </nav>
  )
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
function AgentView({ a, b, show }: { a: Person; b: Board; show: (t: Task) => void }) {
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
export function App() {
  const screen = useScreen()
  const data = useBoard()
  const { board: b, space, cap, connection } = data
  const demo = space === 'demo'
  const [{ tab, task }, route] = useState(initialRoute)
  const [prefs, style] = useState<Preferences>(() => ({ ...defaults, ...saved('luma.todos.style', {}) }))
  const [tool, popup] = useState<Tool>(null)
  const [filter, filterBy] = useState('')
  const [expandedQuestions, reveal] = useState(false)
  const [member, display] = useState('')
  const [item, setItem] = useState<Pending | null>(null)
  const [returnTo, setFrom] = useState('')
  const [menu, toggle] = useState<'workspace' | 'filter' | null>(null)
  const [toast, tell] = useState('')
  const filterWrap = useRef<HTMLDivElement>(null)
  const inside = screen.dual
  const scrolling = useRef<HTMLDivElement>(null)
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
  const activeTasks = b.tasks.filter((t) => status(t) !== 'done')
  const complete = b.tasks.filter((t) => status(t) === 'done').sort((a, b) => b.at.localeCompare(a.at))
  const all = tab === 'done' ? complete : activeTasks
  const who = person(b, filter)
  const team = person(b, member) || people[0]
  const filtered = who ? all.filter((t) => collaborators(t).includes(who.id)) : all
  const questions = tab === 'progress' ? pending(filtered) : []
  const groups = [
    { title: '进行中', items: filtered.filter((t) => status(t) === 'active') },
    { title: '待继续', items: filtered.filter((t) => status(t) === 'queued') },
    { title: '等待中', items: filtered.filter((t) => status(t) === 'waiting') },
  ]
  const main = groups.flatMap((g) => g.items)
  const selected =
    b.tasks.find((t) => t.id === task) ||
    (inside ? questions[0]?.task || main[0] || filtered[0] : undefined)
  const first = all[0]
  const peopleOnBoard = people.filter((p) => all.some((t) => collaborators(t).includes(p.id)))
  const caption =
    tab === 'people'
      ? people.length
        ? people.length + ' 位助手，共同维护任务和交接记录'
        : '助手接入后会出现在这里'
      : tab === 'done'
        ? complete.length
          ? '共完成 ' + complete.length + ' 项任务，随时可以回来查看结果。'
          : '完成的任务会收在这里。'
        : activeTasks.length
          ? peopleOnBoard.length
            ? peopleOnBoard.length + ' 位助手在跟进 ' + activeTasks.length + ' 项任务'
            : activeTasks.length + ' 项任务'
          : '目前没有进行中的任务'
  const number = activeTasks.reduce((sum, t) => sum + need(t).length, 0)
  const showTools = (x: Tool) => {
    toggle(null)
    popup(x)
  }
  const setRoute = (r: Route, push = false) => {
    route(r)
    try {
      const url = '#/' + r.tab + (r.task ? '/' + r.task : '')
      if (location.hash !== url) history[push ? 'pushState' : 'replaceState']({ task: !!r.task }, '', url)
    } catch {}
  }
  const go = (key: Tab) => {
    filterBy('')
    display('')
    reveal(false)
    showTools(null)
    setItem(null)
    setRoute({ tab: key, task: '' })
    scrolling.current?.scrollTo({ top: 0 })
    window.scrollTo({ top: 0 })
  }
  const see = (t: Task) => {
    if (filter && !collaborators(t).includes(filter)) filterBy('')
    showTools(null)
    setRoute({ tab: status(t) === 'done' ? 'done' : 'progress', task: t.id }, !task && !embedded)
  }
  const closeTask = () =>
    setRoute({ tab: task && selected && status(selected) === 'done' ? 'done' : tab, task: '' })
  const open = (p: Pending) => {
    setFrom(task)
    setItem(p)
    showTools('decision')
  }
  const closeTools = () => {
    showTools(null)
    setItem(null)
  }
  const switchSpace = (s: Space) => {
    data.setSpace(s)
    go('progress')
  }
  const pick = (p: Preferences) => {
    style(p)
    persist('luma.todos.style', p)
  }
  const showPerson = (p: Person) => {
    display(p.id)
    if (!inside) showTools('member')
  }
  const notify = (m: string) => {
    tell('')
    requestAnimationFrame(() => tell(m))
  }
  const send = async (text: string) => {
    const saved = await data.submit(item!, text)
    const name = person(b, item!.question.by)?.name || '助手'
    closeTools()
    if (!returnTo) closeTask()
    notify(saved ? '已记录选择，' + name + '可以继续了' : '已记录本次回复，关闭页面后可能丢失')
  }
  useEffect(() => {
    document.documentElement.style.colorScheme = night ? 'dark' : 'light'
    document.documentElement.dataset.mode = night ? 'dark' : 'light'
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', night ? '#171a26' : '#ebf6ff')
  }, [night])
  useEffect(() => {
    document.title = (selected?.title || tabs.find((t) => t.key === tab)?.label) + ' · Luma Todo'
  }, [tab, selected?.title])
  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => tell(''), 3500)
    return () => clearTimeout(id)
  }, [toast])
  useEffect(() => {
    const pop = () => {
      route(initialRoute())
      showTools(null)
    }
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) {
        if (menu) toggle(null)
        else if (task) closeTask()
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (!tool) showTools('search')
      }
    }
    const off = (e: Event) => {
      if (e.target instanceof Element && !e.target.closest('.pop-wrap')) toggle(null)
    }
    window.addEventListener('keydown', key)
    document.addEventListener('pointerdown', off)
    window.addEventListener('popstate', pop)
    return () => {
      window.removeEventListener('keydown', key)
      document.removeEventListener('pointerdown', off)
      window.removeEventListener('popstate', pop)
    }
  }, [tab, task, tool, menu])
  useEffect(() => {
    if (
      item &&
      tool === 'decision' &&
      !pending(b.tasks).some((i) => i.question.id === item.question.id)
    ) {
      closeTools()
      notify('选择已经更新')
    }
  }, [b.version, tool])
  const nav = <Navigation tab={tab} go={go} number={number} />
  const menuLine = (
    <div className="pop-wrap profile">
      <button
        className="space-pill glass"
        onClick={() => toggle(menu === 'workspace' ? null : 'workspace')}
        aria-expanded={menu === 'workspace'}
        aria-label={demo ? '示例空间' : '我的任务'}
      >
        {demo ? <Layers /> : <UserRound />}
        <span>{demo ? '示例空间' : '我的任务'}</span>
        <ChevronDown />
      </button>
      {menu === 'workspace' && (
        <div className="pop workspace-pop">
          <p>切换空间</p>
          <MenuLine icon={<UserRound />} selected={!demo} action={() => switchSpace('shared')}>
            我的任务
          </MenuLine>
          <MenuLine icon={<FlaskConical />} selected={demo} action={() => switchSpace('demo')}>
            示例空间
          </MenuLine>
          <hr />
          <MenuLine icon={<PlugZap />} action={() => showTools('link')}>
            接入助手
          </MenuLine>
          <MenuLine icon={<Palette />} action={() => showTools('looks')}>
            外观
          </MenuLine>
          {!embedded && (
            <a className="menu-item" href="?preview=phone">
              <PanelsTopLeft />
              <span>多端预览</span>
              <ArrowUpRight className="muted" />
            </a>
          )}
          <MenuLine icon={<Download />} action={() => showTools('files')}>
            保存与下载
          </MenuLine>
          {demo && (
            <>
              <hr />
              <MenuLine icon={<RotateCcw />} destructive action={() => showTools('reset')}>
                恢复示例
              </MenuLine>
            </>
          )}
        </div>
      )}
    </div>
  )
  useEffect(() => {
    if (menu !== 'filter') return
    const parent = filterWrap.current
    const popup = parent?.querySelector<HTMLElement>('.filter-menu')
    if (!parent || !popup) return
    const place = () => {
      const box = parent.getBoundingClientRect()
      const bottom = screen.horizontal
        ? screen.split
        : innerHeight - (screen.mobile || screen.vertical ? 86 : 0)
      const above = box.top - 16,
        below = bottom - box.bottom - 16
      popup.classList.toggle('up', below < Math.min(280, popup.scrollHeight) && above > below)
      popup.style.maxHeight = Math.min(300, Math.max(136, below, above)) + 'px'
    }
    place()
    window.addEventListener('scroll', place, true)
    return () => window.removeEventListener('scroll', place, true)
  }, [menu, screen, people.length])
  const filters =
    tab !== 'people' && (all.length > 1 || !!who) ? (
      <div className="pop-wrap team-filter" ref={filterWrap}>
        <button
          onClick={() => toggle(menu === 'filter' ? null : 'filter')}
          aria-expanded={menu === 'filter'}
          className={'filter ' + (who ? 'selected' : '')}
        >
          {who ? <FaceArt face={who.face} /> : <ListFilter />}
          <span>{who?.name || '全部助手'}</span>
          <ChevronDown />
        </button>
        {menu === 'filter' && (
          <div className="pop filter-menu">
            <MenuLine
              icon={<UsersRound />}
              selected={!who}
              action={() => {
                filterBy('')
                toggle(null)
                closeTask()
              }}
            >
              全部助手
            </MenuLine>
            {people.map((p) => (
              <MenuLine
                key={p.id}
                icon={<FaceArt face={p.face} />}
                selected={p.id === filter}
                action={() => {
                  filterBy(p.id)
                  toggle(null)
                  closeTask()
                }}
              >
                {p.name}
              </MenuLine>
            ))}
          </div>
        )}
      </div>
    ) : null
  const rows = (items: Task[]) =>
    items.map((t) => (
      <Row
        key={t.id}
        task={t}
        board={b}
        open={() => see(t)}
        selected={inside && t.id === selected?.id}
        agent={filter}
      />
    ))
  const head = (
    <header className="app-header">
      <button aria-label="Luma 首页" className="brand" onClick={() => go('progress')}>
        <img src={window.__ART__.mark} width="37" height="37" alt="" />
        <span>Luma</span>
      </button>
      {!inside && !screen.mobile && nav}
      <div className="toolbar">
        <Icon text="搜索任务" cls="search-toggle" click={() => showTools('search')}>
          <Search />
        </Icon>
        {menuLine}
      </div>
    </header>
  )
  const empty = !demo && cap.mode === 'offline'
  const noTasks = (
    <div className="empty">
      <i>{who ? <ListFilter /> : empty ? <PlugZap /> : tab === 'done' ? <CheckCheck /> : <Inbox />}</i>
      <h2>
        {who
          ? '这位助手没有相关任务'
          : empty
            ? '接入你的第一位助手'
            : tab === 'done'
              ? '还没有已完成的任务'
              : first || people.length
                ? '暂时没有需要跟进的事'
                : '任务列表还是空的'}
      </h2>
      <p>
        {who
          ? '切换回全部助手，看看其他任务。'
          : empty
            ? '在本机运行协作包，接入的助手就能在这里共同更新进度。'
            : tab === 'done'
              ? '助手完成任务后，结果会自动归入这里。'
              : '把想做的事交给助手，新的进展会显示在这里。'}
      </p>
      {who ? (
        <button className="soft-button" onClick={() => filterBy('')}>
          查看全部助手
        </button>
      ) : (
        !demo &&
        (empty || !people.length) && (
          <button className="primary-button" onClick={() => showTools('link')}>
            接入助手
            <ArrowRight />
          </button>
        )
      )}
    </div>
  )
  const list = (
    <>
      {questions.length > 0 && (
        <section className="questions" aria-label="等你决定">
          {questions.slice(0, expandedQuestions ? undefined : 2).map((i) => (
            <QuestionCard
              item={i}
              key={i.question.id}
              selected={inside && i.task.id === selected?.id}
              open={() => (inside && i.task.id !== selected?.id ? see(i.task) : open(i))}
            />
          ))}
          {questions.length > 2 && (
            <button
              className="expose"
              aria-expanded={expandedQuestions}
              onClick={() => reveal(!expandedQuestions)}
            >
              {expandedQuestions ? '收起问题' : '还有 ' + (questions.length - 2) + ' 个问题等你决定'}
              <ChevronDown />
            </button>
          )}
        </section>
      )}
      {tab === 'progress' &&
        groups.map((g) => (
          <Group
            title={g.title}
            count={g.items.length}
            key={g.title + filter}
            limit={screen.mobile || inside ? 5 : 7}
            action={main[0] === g.items[0] ? filters : undefined}
          >
            {rows(g.items)}
          </Group>
        ))}
      {tab === 'done' && (
        <Group key={filter} title="任务结果" count={filtered.length} action={filters} limit={10}>
          {rows(filtered)}
        </Group>
      )}
      {tab === 'people' ? (
        <>
          {people.length ? (
            <div className="agents">
              {people.map((p) => (
                <AgentCard
                  key={p.id}
                  b={b}
                  a={p}
                  click={() => showPerson(p)}
                  selected={inside && p.id === team?.id}
                />
              ))}
            </div>
          ) : (
            noTasks
          )}
          {people.length > 0 && (
            <button className="add-people" onClick={() => showTools('link')}>
              <PlugZap />
              接入助手
              <ChevronRight />
            </button>
          )}
        </>
      ) : !filtered.length ? (
        noTasks
      ) : null}
      {tab === 'progress' && !!questions.length && !main.length && (
        <div className="only-filter">{filters}</div>
      )}
    </>
  )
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
      style={
        {
          ...theme.variables,
          '--hinge': screen.hinge + 'px',
          '--split': screen.split + 'px',
        } as CSSProperties
      }
    >
      <div className="workspace">
        <div className="browse" ref={scrolling}>
          <div className="art-sky" aria-hidden="true" />
          {head}
          <main>
            <div className="intro">
              <h1>{tab === 'progress' ? '任务进展' : tab === 'done' ? '已完成' : '协作助手'}</h1>
              <div className="lead">
                {tab === 'progress' && !!peopleOnBoard.length && (
                  <button aria-label="查看协作助手" onClick={() => go('people')}>
                    <Faces people={peopleOnBoard} />
                  </button>
                )}
                <span>
                  {!demo && connection === 'loading'
                    ? '正在读取任务'
                    : empty
                      ? '由接入的助手共同维护。'
                      : caption}
                </span>
              </div>
            </div>
            {connection === 'stale' && !demo && (
              <button className="offline" onClick={data.refresh}>
                <CloudOff />
                暂时断开连接，显示上次进展。点击重试
              </button>
            )}
            {connection === 'loading' && !demo ? <Busy /> : list}
          </main>
        </div>
        {(inside || screen.mobile) && <div className="dock">{nav}</div>}
        {inside && (
          <aside
            className="second"
            aria-label={tab === 'people' ? '助手详情' : '任务详情'}
            key={tab + '/' + (tab === 'people' ? team?.id : selected?.id)}
          >
            {tab === 'people' && team ? (
              <AgentView a={team} b={b} show={see} />
            ) : selected ? (
              <Detail embedded task={selected} board={b} answer={open} />
            ) : (
              <div className="empty">
                <MessageSquareMore />
                点选任务即可查看进展
              </div>
            )}
          </aside>
        )}
        {inside && <div className="hinge" aria-hidden="true" />}
      </div>
      {!inside && selected && !tool && (
        <Modal title="任务详情" close={closeTask} kind="task-modal">
          <div className="modal-body">
            <Detail key={selected.id} task={selected} board={b} answer={open} />
          </div>
        </Modal>
      )}
      {tool === 'decision' && item && (
        <Decision
          item={item}
          close={closeTools}
          send={send}
          detail={() => {
            closeTools()
            see(item.task)
          }}
          demo={demo}
        />
      )}
      {tool === 'search' && <SearchBox b={b} close={closeTools} show={see} />}
      {tool === 'looks' && <Appearance prefs={prefs} pick={pick} close={closeTools} />}
      {tool === 'link' && (
        <ConnectionBox
          cap={cap}
          space={space}
          close={closeTools}
          open={() => switchSpace('shared')}
          people={data.registered}
        />
      )}
      {tool === 'files' && <Files close={closeTools} cap={cap} />}
      {tool === 'member' && team && (
        <Modal close={closeTools} title="助手详情" kind="task-modal">
          <div className="modal-body">
            <AgentView a={team} b={b} show={see} />
          </div>
        </Modal>
      )}
      {tool === 'reset' && (
        <Modal title="恢复示例" close={closeTools} kind="reset-modal">
          <div className="modal-body">
            <p>将恢复示例任务和初始选项。你的真实任务会保留。</p>
          </div>
          <div className="dialog-foot">
            <button className="soft-button" onClick={closeTools}>
              取消
            </button>
            <button
              className="primary-button"
              onClick={() => {
                data.reset()
                go('progress')
                notify('示例已恢复')
              }}
            >
              恢复示例
            </button>
          </div>
        </Modal>
      )}
      {toast && (
        <div className="toast" role="status">
          <Check />
          {toast}
        </div>
      )}
    </div>
  )
}
