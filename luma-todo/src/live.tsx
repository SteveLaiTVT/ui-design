import { useEffect, useState } from 'react'
import type { Person } from './state'
import type { TaskOutline, FollowUp } from './intake'
import { organize, validOutline, maxInput } from './intake'
import { ShieldCheck, CalendarDays, MapPin, Wallet, ListChecks } from 'lucide-react'

export function useLiveOutline(text: string, people: Person[], simulate: boolean, context?: FollowUp) {
  const [remote, setRemote] = useState<{ text: string; value: TaskOutline }>()
  const agent = window.lumaTaskAgent
  const enabled = !!text && !simulate && text.length <= maxInput && !!agent?.preview
  useEffect(() => {
    setRemote(undefined)
    if (!enabled || !agent?.preview) return
    const ctrl = new AbortController()
    const id = window.setTimeout(async () => {
      try {
        const value = await agent.preview!({
          text,
          people: people.map(({ id, name, role }) => ({ id, name, role })),
          locale: navigator.language,
          signal: ctrl.signal,
          followUp: context ? structuredClone(context) : undefined,
        })
        if (!ctrl.signal.aborted) setRemote({ text, value: validOutline(value, people) })
      } catch {}
    }, 360)
    return () => {
      clearTimeout(id)
      ctrl.abort()
    }
  }, [text, enabled, agent, people])
  if (!text || text.length > maxInput) return null
  return enabled && remote?.text === text ? remote.value : organize(text, people)
}

const icons = { time: CalendarDays, route: MapPin, budget: Wallet, note: ShieldCheck }
export function LiveBrief({ outline, raw }: { outline: TaskOutline; raw: string }) {
  const { title, facts, steps } = outline
  const notes = facts.filter((f) => f.kind === 'note')
  const details = facts.filter((f) => f.kind !== 'note')
  const when = details.find((f) => f.kind === 'time')?.text
  const subject = when && title.startsWith(when) ? title.slice(when.length).replace(/^的/, '') : title
  const actions = steps
    .filter(
      (s) =>
        !/^汇总交通和住宿方案$/.test(s) &&
        !(/^对比/.test(s) && notes.some((f) => /最重要|最看重|重点|在意/.test(f.text))),
    )
    .slice(0, 3)
  if (!subject || (!facts.length && !actions.length && raw.length < 12)) return null
  return (
    <section className="live-brief" aria-label="实时整理">
      <header>
        <img src={window.__ART__.mark} width="20" height="20" alt="Luma" />
        正在整理
      </header>
      <h3>{subject}</h3>
      {details.length > 0 && (
        <div className="live-facts">
          {details.map(({ kind, text }, i) => {
            const Icon = icons[kind]
            return (
              <span key={i}>
                <Icon />
                <b key={text}>{text}</b>
              </span>
            )
          })}
        </div>
      )}
      {actions.length > 0 && (
        <div className="live-actions">
          <ListChecks />
          <p>
            {actions.map((s, i) => (
              <span key={i}>{s}</span>
            ))}
          </p>
        </div>
      )}
      {notes.map((f, i) => (
        <div className="live-limit" key={i}>
          {/^(?:先不|不能|别|不要)/.test(f.text) ? <ShieldCheck /> : <ListChecks />}
          {f.text}
        </div>
      ))}
    </section>
  )
}
