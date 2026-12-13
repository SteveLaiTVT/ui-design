import { useRef } from 'react'
import type { HTMLAttributes, PointerEvent } from 'react'
import type { Option } from './core.js'

type Segments = {
  id: number
  x: number
  y: number
  bounds: DOMRect
  first: number
  width: number
  nodes: HTMLElement[]
  candidate: number
  moving: boolean
}

export function useSlideSelection<T extends string>(
  options: ReadonlyArray<Option<T>>,
  select: (value: T) => void,
  disabled = false,
): HTMLAttributes<HTMLDivElement> {
  const active = useRef<Segments | null>(null)
  const suppressClick = useRef(false)
  const clear = (target: HTMLElement) => {
    const session = active.current
    if (!session) return
    session.nodes.forEach((n) => n.removeAttribute('data-preview'))
    target.style.removeProperty('--lu-slide')
    target.removeAttribute('data-sliding')
    active.current = null
  }
  return {
    onPointerDown(e) {
      suppressClick.current = false
      if (disabled || options.length < 2 || !e.isPrimary || e.button !== 0) return
      const area = e.currentTarget
      const nodes = [...area.querySelectorAll<HTMLElement>(':scope > label, :scope > button')]
      if (nodes.length !== options.length) return
      const rect = nodes[0].getBoundingClientRect()
      const next = nodes[1].getBoundingClientRect()
      const width = next.x - rect.x
      if (!width) return
      active.current = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        bounds: area.getBoundingClientRect(),
        first: rect.x + rect.width / 2,
        width,
        nodes,
        candidate: -1,
        moving: false,
      }
    },
    onPointerMove(e) {
      const session = active.current
      if (!session || session.id !== e.pointerId) return
      const target = e.currentTarget
      if (!session.moving) {
        const dx = Math.abs(e.clientX - session.x)
        const dy = Math.abs(e.clientY - session.y)
        if (dy > 8 && dy > dx) {
          clear(target)
          return
        }
        if (dx < 6) return
        session.moving = true
        suppressClick.current = true
        target.setPointerCapture(e.pointerId)
        target.dataset.sliding = 'true'
      }
      const pos = Math.min(options.length - 1, Math.max(0, (e.clientX - session.first) / session.width))
      const index = Math.round(pos)
      target.style.setProperty('--lu-slide', String(pos))
      if (index !== session.candidate) {
        session.nodes[session.candidate]?.removeAttribute('data-preview')
        if (!options[index]?.disabled) session.nodes[index]?.setAttribute('data-preview', 'true')
        session.candidate = index
      }
    },
    onPointerUp(e) {
      const session = active.current
      if (!session || session.id !== e.pointerId) return
      const choice = options[session.candidate]
      const rect = session.bounds
      const inside =
        e.clientY > rect.top - 44 &&
        e.clientY < rect.bottom + 44 &&
        e.clientX > rect.left - 44 &&
        e.clientX < rect.right + 44
      clear(e.currentTarget)
      if (!disabled && session.moving && inside && choice && !choice.disabled) select(choice.value)
    },
    onPointerLeave(e) {
      if (!active.current?.moving) clear(e.currentTarget)
    },
    onPointerCancel(e) {
      clear(e.currentTarget)
    },
    onLostPointerCapture(e) {
      if (e.target === e.currentTarget) clear(e.currentTarget)
    },
    onClickCapture(e) {
      if (suppressClick.current && e.detail !== 0) {
        e.preventDefault()
        e.stopPropagation()
      }
      suppressClick.current = false
    },
  }
}

type Pull = { id: number; start: number; time: number; target: HTMLElement }

export function useSheetPull(enabled: boolean, close: () => void): HTMLAttributes<HTMLDivElement> {
  const current = useRef<Pull | null>(null)
  function finish(e: PointerEvent, commit: boolean) {
    const pull = current.current
    if (!pull || pull.id !== e.pointerId) return
    current.current = null
    const distance = Math.max(0, e.clientY - pull.start)
    const elapsed = Math.max(1, e.timeStamp - pull.time)
    const threshold = Math.min(144, Math.max(58, pull.target.offsetHeight * 0.28))
    pull.target.removeAttribute('data-pulling')
    pull.target.style.removeProperty('--lu-pull')
    if (enabled && commit && (distance >= threshold || (distance > 36 && distance / elapsed > 0.68)))
      close()
  }
  if (!enabled) return {}
  return {
    onPointerDown(e) {
      if (
        !e.isPrimary ||
        e.button !== 0 ||
        (e.target as Element).closest('button,a,input,textarea,select,[contenteditable]')
      )
        return
      const target = e.currentTarget.parentElement
      if (!target) return
      current.current = { id: e.pointerId, target, start: e.clientY, time: e.timeStamp }
      e.currentTarget.setPointerCapture(e.pointerId)
      target.dataset.pulling = 'true'
    },
    onPointerMove(e) {
      const pull = current.current
      if (!pull || e.pointerId !== pull.id) return
      pull.target.style.setProperty('--lu-pull', Math.max(0, e.clientY - pull.start) + 'px')
    },
    onPointerUp: (e) => finish(e, true),
    onPointerCancel: (e) => finish(e, false),
    onLostPointerCapture: (e) => {
      if (e.target === e.currentTarget) finish(e, false)
    },
  }
}
