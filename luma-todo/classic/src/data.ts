import { useEffect, useRef, useState } from 'react'
import { answer, blank, Issue } from './state'
import type { Board, Pending } from './state'
import { sampleBoard } from './example'

export type Space = 'demo' | 'shared'
export type Cap = {
  mode: 'local' | 'remote' | 'offline'
  config?: string
  url?: string
  changeKey?: string
}
export type Connection = 'open' | 'offline' | 'stale' | 'loading'
export const storeKey = 'luma.todos.sample.3'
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
  const [real, setReal] = useState<Board>(blank)
  const [cap, setCap] = useState<Cap>({ mode: 'offline' })
  const [space, choose] = useState<Space>(() =>
    saved<Space>('luma.todos.space', site && base.hostname === '127.0.0.1' ? 'shared' : 'demo'),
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
    persist('luma.todos.space', s)
  }
  const syncDemo = (b: Board) => {
    setDemo(b)
    const stored = persist(storeKey, b)
    c.current?.postMessage(b)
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
        const pref = saved<Space | null>('luma.todos.space', null)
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
      if (!attempted.current && !chosen.current && version.current < 0)
        choose(saved('luma.todos.space', 'demo'))
      connect(version.current < 0 ? 'offline' : 'stale')
    } finally {
      clearTimeout(timeout)
      active.current = false
      attempted.current = true
    }
  }
  useEffect(() => {
    const load = (e: StorageEvent) => {
      if (e.key === storeKey) {
        const board = saved<Board | null>(storeKey, null)
        if (board) setDemo(board)
      }
    }
    window.addEventListener('storage', load)
    try {
      c.current = new BroadcastChannel('luma.todos.demo')
      c.current.onmessage = (e) => {
        if (e.data?.tasks) setDemo(e.data)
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
  const submit = async (p: Pending, text: string) => {
    if (space === 'demo') {
      const save = async () => {
        const old = saved<Board>(storeKey, demo)
        return syncDemo(answer(old, p, text))
      }
      return navigator.locks?.request
        ? await navigator.locks.request('luma-demo-change', save)
        : await save()
    }
    if (cap.mode === 'offline') throw new Issue('OFFLINE', '没有连接到共享空间，请先接入助手。')
    const data = { task: p.task.id, step: p.step.id, rev: p.step.rev, questionId: p.question.id, text }
    const request = new AbortController()
    const cutoff = setTimeout(() => request.abort(), 14000)
    const response = await fetch('/api/answer', {
      method: 'POST',
      body: JSON.stringify(data),
      headers: { 'Content-Type': 'application/json', 'X-Luma-UI': cap.changeKey || 'reply' },
      signal: request.signal,
    }).finally(() => clearTimeout(cutoff))
    if (response.status === 403) {
      await pull(true)
      throw new Issue('OFFLINE', '连接状态已变化，请核对后重新确认。')
    }
    if (response.status === 409) {
      await pull(true)
      throw new Issue('CONFLICT', '这一步已有新进展，请查看最新任务。')
    }
    if (!response.headers.get('content-type')?.includes('application/json'))
      throw new Issue('OFFLINE', '没有收到确认，请重新连接后核对回复。')
    const res = await response.json()
    if (!response.ok || !res.board)
      throw new Issue(res.code || 'ERROR', res.error || '回复未保存，请重新连接。')
    if (res.board.version >= version.current) {
      setReal(res.board)
      version.current = res.board.version
    }
    connect('open')
    return true
  }
  return {
    board: space === 'demo' ? demo : real,
    space,
    setSpace,
    cap,
    connection,
    registered: real.people.length,
    submit,
    refresh: () => pull(true),
    reset: () => syncDemo(sampleBoard()),
  }
}
