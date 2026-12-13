import type { ComponentId, Settings, Category } from '../../luma-ui/src/site/catalog'
import {
  Smartphone,
  Tablet,
  PanelsLeftRight,
  Shapes,
  Layers3,
  PanelsTopLeft,
  Bookmark,
  GalleryHorizontalEnd,
} from 'lucide-react'

export type Product = 'library' | 'foundations' | 'layouts' | 'saved'
export type Family = 'phone' | 'book' | 'tablet'
export type Mode = Family | 'compare' | 'actual'
export type Axis = 'vertical' | 'horizontal' | 'flat'
export type Size = { w: number; h: number; axis: Axis }
export type Device = Size & { family: Family; hinge?: number }
export type View = 'compact' | 'book' | 'table' | 'portrait' | 'wide'
export type UserTheme = {
  dark: boolean
  system: boolean
  seed: string
  contrast: boolean
  opaque: boolean
  still: boolean
  radius: 'compact' | 'regular' | 'rounded'
}
export type Pin = { id: ComponentId; settings: Settings }
export type UIState = {
  scene: Product
  component: ComponentId | ''
  category: Category
  designs: Record<string, Settings>
  pins: Pin[]
  base: number
  inspect: number
  material: number
  backdrop: number
  compare: string
  strength: number
  blur: number
  volume: number
  picked: string[]
  speed: number
  playback: number
  liked: boolean
  more: boolean
  layoutChoice: number
  track: number
  query: string
  theme: UserTheme
  grid: boolean
}
export type Config = UIState & {
  device: Device
  actual: boolean
  stacked: boolean
  framed: boolean
}
export type Change = (value: Partial<UIState>) => void
export type Demo = { config: Config; change: Change; style: ReturnType<typeof metrics> }
export const baseTheme: UserTheme = {
  dark: false,
  system: false,
  seed: '#7055ff',
  contrast: false,
  opaque: false,
  still: false,
  radius: 'regular',
}
export const initial: UIState = {
  scene: 'library',
  component: '',
  category: '全部',
  designs: {},
  pins: [],
  base: 0,
  inspect: 0,
  material: 5,
  backdrop: 0,
  compare: '',
  strength: 16,
  blur: 18,
  volume: 63,
  picked: [],
  speed: 1,
  playback: 0,
  liked: false,
  more: false,
  layoutChoice: 0,
  track: 0,
  query: '',
  grid: false,
  theme: baseTheme,
}
export const scenes = [
  { key: 'library', name: '组件库', short: '组件', icon: Shapes },
  { key: 'foundations', name: '设计基础', short: '基础', icon: Layers3 },
  { key: 'layouts', name: '布局规范', short: '布局', icon: PanelsTopLeft },
  { key: 'saved', name: '我的收藏', short: '收藏', icon: Bookmark },
] as const
export const families = [
  { key: 'phone', name: '手机', icon: Smartphone },
  { key: 'book', name: '折叠屏', icon: PanelsLeftRight },
  { key: 'tablet', name: '平板', icon: Tablet },
] as const
export const modes = [
  { key: 'compare', name: '三端对比', icon: GalleryHorizontalEnd },
  ...families,
] as const
export const examples: Record<Family, Size[]> = {
  phone: [
    [320, 700],
    [360, 800],
    [390, 844],
    [412, 915],
    [430, 932],
  ].map(([w, h]) => ({ w, h, axis: 'flat' })),
  book: [
    { w: 344, h: 882, axis: 'flat' },
    { w: 360, h: 840, axis: 'flat' },
    { w: 672, h: 824, axis: 'vertical' },
    { w: 720, h: 840, axis: 'vertical' },
    { w: 768, h: 884, axis: 'vertical' },
    { w: 884, h: 768, axis: 'vertical' },
    { w: 840, h: 768, axis: 'horizontal' },
  ],
  tablet: [
    [744, 1133],
    [834, 1194],
    [1024, 768],
    [1194, 834],
    [1280, 800],
    [1366, 1024],
  ].map(([w, h]) => ({ w, h, axis: 'flat' })),
}
export const defaults = { phone: examples.phone[2], book: examples.book[3], tablet: examples.tablet[2] }
export const gaps = { vertical: 18, horizontal: 18, flat: 0 }
export function metrics(device: Device, scene: Product) {
  const { w, h, family } = device
  const axis = family === 'book' ? device.axis : 'flat'
  const table = axis === 'horizontal' && h >= 620 && w >= 620
  const split = axis === 'vertical' && w >= 640
  const phone = family === 'phone' || w < 640 || (family === 'book' && axis === 'flat')
  const view: View = split
    ? 'book'
    : table
      ? 'table'
      : phone
        ? 'compact'
        : w >= 1000
          ? 'wide'
          : 'portrait'
  const dual = split || table
  const tablet = !dual && !phone
  const landscape = phone && w >= 540 && h <= 550
  const pad = dual ? (w >= 720 ? 20 : 16) : phone ? (w >= 375 ? 18 : 14) : w >= 1180 ? 28 : 20
  const space = dual || phone ? 14 : w >= 1180 ? 20 : 16
  const rail = tablet ? (w >= 1180 ? 184 : w >= 960 ? 84 : 72) : 0
  const gap = dual ? (device.hinge ?? gaps[axis]) : 0
  const columns = dual ? 4 : tablet ? (view === 'wide' ? 12 : 8) : landscape ? 8 : 4
  const content = w - rail - 2 * pad
  const cards =
    landscape || table
      ? 2
      : tablet
        ? Math.max(1, Math.min(4, Math.floor((content + space) / ((w < 730 ? 255 : 285) + space))))
        : 1
  const title = split
    ? '左右分栏'
    : table
      ? '上下分区'
      : phone
        ? landscape
          ? '横屏双列'
          : family === 'book'
            ? '外屏单列'
            : '单列布局'
        : rail >= 160
          ? '展开侧栏'
          : '侧边导航'
  const detail =
    scene === 'layouts'
      ? columns + ' 栏网格'
      : scene === 'saved'
        ? '收藏变体'
        : scene === 'foundations'
          ? '设计基础'
          : dual
            ? '目录与变体'
            : phone
              ? '底部导航'
              : cards + ' 列组件'
  return {
    phone,
    split,
    table,
    dual,
    tablet,
    landscape,
    view,
    pad,
    space,
    rail,
    gap,
    columns,
    cards,
    title,
    detail,
  }
}
export function current(width: number, height: number): Device {
  const viewport = window as typeof window & {
    viewport?: { segments?: DOMRect[] }
    getWindowSegments?: () => DOMRect[]
  }
  const spans =
    viewport.viewport?.segments ||
    (viewport.visualViewport as (VisualViewport & { segments?: DOMRect[] }) | null)?.segments ||
    viewport.getWindowSegments?.()
  const vertical = matchMedia('(horizontal-viewport-segments: 2)').matches
  const horizontal = matchMedia('(vertical-viewport-segments: 2)').matches
  const physical = spans?.length === 2
  const axis: Axis = physical
    ? Math.abs(spans[0].x - spans[1].x) > 0
      ? 'vertical'
      : 'horizontal'
    : vertical
      ? 'vertical'
      : horizontal
        ? 'horizontal'
        : 'flat'
  const family =
    axis !== 'flat' ? 'book' : width < 640 || (height <= 550 && width < 1000) ? 'phone' : 'tablet'
  if (physical && spans) {
    const [a, b] = spans
    const delta =
      axis === 'vertical'
        ? Math.max(a.left, b.left) - Math.min(a.right, b.right)
        : Math.max(a.top, b.top) - Math.min(a.bottom, b.bottom)
    if (Number.isFinite(delta) && delta >= 0) return { w: width, h: height, axis, family, hinge: delta }
  }
  return { w: width, h: height, axis, family }
}

export function pinned(a: Pin, b: Pin) {
  return a.id === b.id && Object.keys(a.settings).every((k) => a.settings[k] === b.settings[k])
}
export function loadPins(fallback: Pin[], key: string): Pin[] {
  try {
    const raw = JSON.parse(localStorage.getItem(key) || 'null')
    return Array.isArray(raw) && raw.every((v) => v?.id && typeof v.settings === 'object' && v.settings)
      ? raw
      : fallback
  } catch {
    return fallback
  }
}
export function storePins(pins: Pin[], key: string) {
  try {
    localStorage.setItem(key, JSON.stringify(pins))
  } catch {}
}
