import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import type { ThemeMode, ThemeOptions } from '../lib'
import { contrastRatio, defaultSeed, normalizeSeed } from '../lib'
import { findComponent } from './catalog'

export const routes = [
  ['components', '组件库'],
  ['foundations', '设计基础'],
  ['scenes', '场景示例'],
  ['guide', '使用指南'],
] as const
export type Route = (typeof routes)[number][0]
export function readRoute() {
  const [key, slug] = location.hash.replace(/^#\/?/, '').split('/')
  const page = routes.find(([id]) => key === id)?.[0] ?? 'components'
  return { page, component: page === 'components' ? findComponent(slug?.split('?')[0]) : undefined }
}
export function useRoute() {
  const [route, set] = useState(readRoute)
  useEffect(() => {
    const update = () => set(readRoute())
    window.addEventListener('hashchange', update)
    window.addEventListener('popstate', update)
    return () => {
      window.removeEventListener('hashchange', update)
      window.removeEventListener('popstate', update)
    }
  }, [])
  useEffect(() => {
    document.title =
      (route.component?.title ?? routes.find(([id]) => id === route.page)?.[1]) + ' · Luma UI'
  }, [route])
  return route
}
export type Preferences = Omit<Required<ThemeOptions>, 'mode'> & { mode: ThemeMode }
export const defaults: Preferences = {
  seed: defaultSeed,
  mode: 'light',
  radius: 'regular',
  contrast: 'standard',
  transparency: 'auto',
  motion: 'auto',
}
export function useSaved<T>(key: string, initial: T, parse?: (v: T) => T) {
  const [value, set] = useState<T>(() => {
    try {
      const data = localStorage.getItem('luma:' + key)
      if (data === null) return initial
      const parsed = JSON.parse(data)
      return parse ? parse(parsed) : parsed
    } catch {
      return initial
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem('luma:' + key, JSON.stringify(value))
    } catch {
    }
  }, [key, value])
  return [value, set] as const
}
export function usePreferences() {
  const [prefs, set] = useSaved<Preferences>('theme.v1', defaults, (p) => ({
    mode: ['light', 'dark', 'system'].includes(p.mode) ? p.mode : defaults.mode,
    radius: ['compact', 'regular', 'rounded'].includes(p.radius) ? p.radius : defaults.radius,
    contrast: p.contrast === 'high' ? 'high' : 'standard',
    motion: p.motion === 'reduced' ? 'reduced' : 'auto',
    transparency: p.transparency === 'reduced' ? 'reduced' : 'auto',
    seed: normalizeSeed(p.seed),
  }))
  const patch = (change: Partial<Preferences>) => set((last) => ({ ...last, ...change }))
  return [prefs, patch] as const
}
export type ThemeControl = { prefs: Preferences; patch: (next: Partial<Preferences>) => void }
export const checkColor = (hex: string) => (contrastRatio(hex, '#ffffff') >= 3 ? '#ffffff' : '#18181b')
export function swatchStyle(hex: string, surface: string): CSSProperties {
  const faint = contrastRatio(hex, surface) < 1.8
  return {
    background: hex,
    color: faint ? 'var(--lu-primary-ink)' : hex,
    '--mark': checkColor(hex),
    '--swatch-edge': faint ? 'var(--lu-faint-ink)' : 'transparent',
  } as CSSProperties
}
export const palette = [
  ['#7055ff', '鸢尾紫'],
  ['#347aff', '湖水蓝'],
  ['#12b990', '薄荷绿'],
  ['#ff8d37', '日落橙'],
  ['#f05791', '莓果粉'],
  ['#25272d', '石墨黑'],
] as const
declare global {
  interface Window {
    __LUMA_FILES__?: Record<string, string>
  }
}
const offlineUrls = new Map<string, string>()
export function artPath(path: string) {
  const cached = offlineUrls.get(path)
  if (cached) return cached
  const source = window.__LUMA_FILES__?.[path]
  if (!source) return './downloads/' + path
  const data = window.atob(source)
  const bytes = new Uint8Array(data.length)
  for (let i = 0; i < data.length; i++) bytes[i] = data.charCodeAt(i)
  const url = URL.createObjectURL(
    new Blob([bytes], { type: path.endsWith('.tgz') ? 'application/gzip' : 'application/zip' }),
  )
  offlineUrls.set(path, url)
  return url
}
export function downloadFile(name: string, content: Blob | string, type = 'text/plain;charset=utf-8') {
  const url = URL.createObjectURL(content instanceof Blob ? content : new Blob([content], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 10000)
}
export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const active = document.activeElement as HTMLElement | null
    const input = document.createElement('textarea')
    input.value = text
    input.setAttribute('aria-label', '复制内容')
    Object.assign(input.style, { position: 'fixed', opacity: '0', top: '0', left: '0' })
    const modal = active?.closest('[role="dialog"]')
    ;(modal ?? document.body).append(input)
    input.focus()
    input.select()
    let success = false
    try {
      success = document.execCommand('copy')
    } catch {
    }
    input.remove()
    active?.focus()
    return success
  }
}
export function openComponent(id: string) {
  const inside = readRoute().component
  if (inside?.id === id) return
  const hash = '#/components/' + id
  if (inside) history.replaceState(history.state, '', hash)
  else history.pushState({ lumaDialog: true }, '', hash)
  window.dispatchEvent(new Event('hashchange'))
}
export function closeComponent() {
  if (!readRoute().component) return
  if (history.state?.lumaDialog) {
    history.back()
    return
  }
  history.replaceState(null, '', '#/components')
  window.dispatchEvent(new Event('hashchange'))
}
