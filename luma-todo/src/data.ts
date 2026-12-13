import { useEffect, useRef, useState } from 'react'
import { apply, blank, Issue } from './state'
import type { Board, Pending, Op } from './state'
import { sampleBoard } from './example'

export type Space = 'demo' | 'shared'
export type Cap = {
  mode: 'local' | 'remote' | 'offline'
  config?: string
  url?: string
  changeKey?: string
}
export type Connection = 'open' | 'offline' | 'stale' | 'loading'
export const storeKey = 'luma.focus.sample.2'
const userKey = 'luma.focus.private.1'
const scopeKey = 'luma.focus.space.' + (window.__SERVICE__ ? 'live' : 'browser')
export const embedded = window.__INSIDE__ === true
const base = new URL(window.__FRAME_URL__ || location.href)
export const site = (base.protocol === 'https:' || base.protocol === 'http:') && !!window.__SERVICE__
export const openPath = (file: string) => new URL(file, window.__HOME__).href
export function saved<T>(key: string, fallback: T): T {
  try {
    const s = localStorage.getItem(key)
    if (s) return JSON.parse(s) as T
  } catch {}
  return fallback
}
export function persist<T>(key: string, v: T) {
  try {
    localStorage.setItem(key, JSON.stringify(v))
    return true
  } catch {
    return false
  }
}
export function useBoard() {
  const [demo, setDemo] = useState<Board>(() => saved(storeKey, null) ?? sampleBoard())
  const [real, setReal] = useState<Board>(() =>
    site ? blank() : (saved<Board | null>(userKey, null) ?? blank()),
  )
  const cache = useRef<Record<string, Board>>({ [storeKey]: demo, [userKey]: real })
  const sync = (key: string, b: Board) => {
    cache.current[key] = b
    if (key === storeKey) setDemo(b)
    else if (!site && key === userKey) setReal(b)
  }
  const [cap, setCap] = useState<Cap>({ mode: 'offline' })
  const [space, choose] = useState<Space>(() =>
    !embedded && !site && base.searchParams.get('capture') === 'demo'
      ? 'demo'
      : saved<Space>(scopeKey, site && base.hostname === '127.0.0.1' ? 'shared' : 'demo'),
  )
  const [connection, connect] = useState<Connection>(site ? 'loading' : 'offline')
  const chosen = useRef(false)
  const version = useRef(-1)
  const unsupported = useRef(false)
  const active = useRef(false)
  const change = useRef('')
  const c = useRef<BroadcastChannel | null>(null)
  const controller = useRef<AbortController | null>(null)
  const attempted = useRef(false)
  const setSpace = (s: Space) => {
    choose(s)
    chosen.current = true
    persist(scopeKey, s)
  }
  const saveCurrent = (key: string, b: Board) => {
    sync(key, b)
    const stored = persist(key, b)
    try {
      c.current?.postMessage({ key, board: b })
    } catch {}
    return stored
  }
  const pull = async (force = false) => {
    if (!site || active.current || unsupported.current || (!force && document.hidden)) return
    active.current = true
    const ctrl = new AbortController()
    controller.current = ctrl
    const timeout = window.setTimeout(() => ctrl.abort(), 6000)
    try {
      const r = await fetch('/api/view' + (version.current >= 0 ? '?v=' + version.current : ''), {
        headers: { Accept: 'application/json', 'X-Luma-Key': change.current },
        cache: 'no-store',
        signal: ctrl.signal,
      })
      if (r.status === 204) {
        connect('open')
        return
      }
      if (!r.headers.get('Content-Type')?.includes('application/json')) throw new Error('unsupported')
      const data = await r.json()
      if (data.mode === 'offline') {
        unsupported.current = true
        throw new Error('offline')
      }
      if (!r.ok || !data.board || !Array.isArray(data.board.tasks)) throw new Error('unavailable')
      const b = data.board as Board
      if (!chosen.current && !attempted.current) {
        const pref = saved<Space | null>(scopeKey, null)
        choose(
          pref ??
            (b.tasks.length > 0 || b.people.length > 0 || data.mode === 'local' ? 'shared' : 'demo'),
        )
      }
      if (b.version >= version.current) {
        setReal(b)
        version.current = b.version
      }
      change.current = data.changeKey || ''
      setCap({ mode: data.mode, config: data.config, url: data.url, changeKey: data.changeKey })
      connect('open')
    } catch {
      if (!attempted.current && !chosen.current && version.current < 0) choose(saved(scopeKey, 'demo'))
      connect(version.current < 0 ? 'offline' : 'stale')
    } finally {
      clearTimeout(timeout)
      active.current = false
      attempted.current = true
    }
  }
  useEffect(() => {
    const load = (e: StorageEvent) => {
      if (e.key === storeKey || (!site && e.key === userKey)) {
        const board = saved<Board | null>(e.key, null)
        if (board && board.version >= cache.current[e.key].version) sync(e.key, board)
      }
    }
    window.addEventListener('storage', load)
    try {
      c.current = new BroadcastChannel('luma.focus.data')
      c.current.onmessage = (e) => {
        const { key, board } = e.data || {}
        if (
          (key === storeKey || (!site && key === userKey)) &&
          board?.version >= cache.current[key].version
        )
          sync(key, board)
      }
    } catch {}
    let timer = 0
    const check = () => {
      if (document.visibilityState === 'visible') pull(true)
    }
    if (site) {
      pull(true)
      timer = window.setInterval(() => {
        if (!unsupported.current) pull()
      }, 6000)
      window.addEventListener('focus', check)
      document.addEventListener('visibilitychange', check)
    }
    return () => {
      clearInterval(timer)
      controller.current?.abort()
      window.removeEventListener('storage', load)
      window.removeEventListener('focus', check)
      document.removeEventListener('visibilitychange', check)
      c.current?.close()
    }
  }, [])

  const mutate = async (op: Op) => {
    if (space === 'demo' || !site) {
      const key = space === 'demo' ? storeKey : userKey
      const run = async () => {
        const here = cache.current[key]
        const old = saved<Board | null>(key, null)
        const b = old && old.version >= here.version ? old : here
        if (b !== here) sync(key, b)
        let next: Board
        if (op.op === 'reset' && key === storeKey) {
          next = sampleBoard()
          next.tasks = [...b.tasks.filter((t) => t.by === 'user'), ...next.tasks]
          next.version = b.version + 1
        } else next = apply(b, op, undefined, true)
        const stored = saveCurrent(key, next)
        return { board: next, stored }
      }
      let lock: LockManager | undefined
      try {
        lock = navigator.locks
      } catch {}
      if (!lock) return await run()
      let entered = false
      try {
        return await lock.request(key + '.update', () => {
          entered = true
          return run()
        })
      } catch (e) {
        if (!entered && e instanceof DOMException && e.name === 'SecurityError') return await run()
        throw e
      }
    }
    if (cap.mode === 'offline') throw new Issue('OFFLINE', '尚未连接本机服务，请重新连接后再试。')
    const request = new AbortController()
    const cutoff = setTimeout(() => request.abort(), 14000)
    try {
      const resp = await fetch(op.op === 'answer' ? '/api/answer' : '/api/task', {
        method: 'POST',
        body: JSON.stringify({ ...op.values, op: op.op }),
        signal: request.signal,
        headers: { 'Content-Type': 'application/json', 'X-Luma-UI': cap.changeKey || 'reply' },
      })
      if (resp.status === 403 || resp.status === 409) await pull(true)
      if (!resp.headers.get('content-type')?.includes('application/json'))
        throw new Issue('OFFLINE', '未收到确认，请刷新后查看任务。')
      const res = await resp.json()
      if (!resp.ok || !res.board) throw new Issue(res.code || 'ERROR', res.error || '未能保存，请重试。')
      if (res.board.version >= version.current) {
        setReal(res.board)
        version.current = res.board.version
      }
      connect('open')
      return { board: res.board as Board, stored: true }
    } catch (e) {
      if (e instanceof Issue) throw e
      connect('stale')
      throw new Issue('OFFLINE', '未收到确认，请重新连接后核对。')
    } finally {
      clearTimeout(cutoff)
    }
  }
  const submit = (p: Pending, text: string) =>
    mutate({
      op: 'answer',
      values: { task: p.task.id, step: p.step.id, rev: p.step.rev, questionId: p.question.id, text },
    })
  return {
    board: space === 'demo' ? demo : real,
    space,
    setSpace,
    cap,
    connection,
    registered: real.people.length,
    mutate,
    submit,
    refresh: () => pull(true),
    reset: () => mutate({ op: 'reset', values: {} }),
  }
}
