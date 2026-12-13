import { surfaceVars } from './materials.js'
import {
  Hct,
  TonalPalette,
  QuantizerCelebi,
  Score,
  argbFromHex,
  hexFromArgb,
} from '@material/material-color-utilities'

export type ColorMode = 'light' | 'dark'
export type ThemeMode = ColorMode | 'system'
export type Material = 'solid' | 'soft' | 'outline' | 'elevated' | 'frosted' | 'liquid'
export type Radius = 'compact' | 'regular' | 'rounded'
export interface ThemeOptions {
  seed?: string
  mode?: ColorMode
  radius?: Radius
  contrast?: 'standard' | 'high'
  transparency?: 'auto' | 'reduced'
  motion?: 'auto' | 'reduced'
}

export const defaultSeed = '#7055ff'
export const normalizeSeed = (input: string) => {
  const raw = input.trim().replace(/^#/, '').toLowerCase()
  const hex =
    raw.length === 3
      ? raw
          .split('')
          .map((x) => x.repeat(2))
          .join('')
      : raw
  if (!/^[0-9a-f]{6}$/.test(hex)) throw new TypeError('主题色应使用 #RGB 或 #RRGGBB 格式')
  return '#' + hex
}

export const tones = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 95, 99, 100] as const

function palette(seed: string) {
  const { hue, chroma } = Hct.fromInt(argbFromHex(normalizeSeed(seed)))
  const neutral = chroma < 8
  const c = neutral ? 0 : Math.max(36, chroma)
  const make = (h: number, s: number) => {
    const p = TonalPalette.fromHueAndChroma((h + 360) % 360, s)
    return (t: number) => hexFromArgb(p.tone(t))
  }
  return {
    primary: make(hue, c),
    secondary: make(hue, c * 0.39),
    tertiary: make(hue + 60, c * 0.66),
    neutral: make(hue - 32, Math.min(4.2, c * 0.085)),
    neutralVariant: make(hue - 27, Math.min(7, c * 0.16)),
  }
}

export function createPalettes(seed = defaultSeed) {
  const colors = palette(seed)
  return Object.fromEntries(
    Object.entries(colors).map(([name, value]) => [
      name,
      Object.fromEntries(tones.map((t) => [t, value(t)])),
    ]),
  ) as Record<keyof typeof colors, Record<(typeof tones)[number], string>>
}

export function createTheme(options: ThemeOptions = {}) {
  const {
    mode = 'light',
    contrast = 'standard',
    radius = 'regular',
    transparency = 'auto',
    motion = 'auto',
  } = options
  const seed = normalizeSeed(options.seed ?? defaultSeed)
  const dark = mode === 'dark',
    high = contrast === 'high'
  const { primary: p, secondary: s, tertiary: t, neutral: n, neutralVariant: v } = palette(seed)
  const grayscale = Hct.fromInt(argbFromHex(seed)).chroma < 8
  const colors = {
    seed: seed,
    primary: grayscale ? p(dark ? 92 : 16) : p(dark ? (high ? 88 : 78) : high ? 35 : 48),
    'primary-ink': grayscale ? p(dark ? 94 : 13) : p(dark ? (high ? 95 : 86) : high ? 28 : 40),
    'on-primary': dark ? p(13) : '#ffffff',
    'primary-soft': s(dark ? 26 : 94.8),
    'primary-line': s(dark ? 47 : 84),
    secondary: s(dark ? 81 : 42),
    tertiary: t(dark ? 82 : 43),
    'tertiary-soft': t(dark ? 22 : 94),
    page: dark ? n(6) : n(97.1),
    surface: dark ? n(12.7) : '#ffffff',
    raised: dark ? n(17.5) : '#ffffff',
    subtle: dark ? n(18.9) : n(96.3),
    muted: dark ? n(25) : n(92.6),
    line: n(dark ? (high ? 50 : 26) : high ? 60 : 90),
    border: v(dark ? (high ? 68 : 33) : high ? 44 : 85),
    ink: n(dark ? (high ? 100 : 97) : high ? 0 : 10),
    'secondary-ink': v(dark ? (high ? 91 : 77) : high ? 21 : 38),
    'muted-ink': v(dark ? (high ? 85 : 69) : high ? 28 : 45),
    'faint-ink': v(dark ? (high ? 77 : 61) : high ? 37 : 54),
    inverse: n(dark ? 96 : 12),
    'on-inverse': n(dark ? 8 : 100),
    success: dark ? '#63dfac' : '#087653',
    danger: dark ? '#ffabb6' : '#c32b46',
    warning: dark ? '#ffc46f' : '#965300',
    info: dark ? '#a7caff' : '#2360bd',
    'on-status': dark ? '#20141c' : '#ffffff',
  }
  const variables: Record<string, string> = Object.fromEntries(
    Object.entries(colors).map(([name, value]) => ['--lu-' + name, value]),
  )
  const factor = { compact: 0.62, regular: 1, rounded: 1.45 }[radius]
  for (const [key, value] of Object.entries({ xs: 8, sm: 12, md: 16, lg: 20, xl: 26 })) {
    variables['--lu-radius-' + key] = Math.round(factor * value) + 'px'
  }
  Object.assign(variables, surfaceVars(mode), {
    '--lu-glass-blur': transparency === 'reduced' ? '0px' : '18px',
    '--lu-glass-fill': transparency === 'reduced' ? '100%' : dark ? '54%' : '55%',
    '--lu-motion-fast': motion === 'reduced' ? '0ms' : '160ms',
    '--lu-motion-normal': motion === 'reduced' ? '0ms' : '280ms',
    '--lu-focus': colors['primary-ink'],
  })
  return { seed, mode, contrast, radius, transparency, motion, colors, variables }
}
export type LumaTheme = ReturnType<typeof createTheme>

export function themeCSS(options: ThemeOptions = {}, selector = ':root') {
  const { mode, variables } = createTheme(options)
  return [
    selector + ' {',
    '  color-scheme: ' + mode + ';',
    ...Object.entries(variables).map(([name, value]) => '  ' + name + ': ' + value + ';'),
    '}',
  ].join('\n')
}

export function contrastRatio(a: string, b: string) {
  function luminance(hex: string) {
    const c = argbFromHex(normalizeSeed(hex))
    const [r, g, blue] = [16, 8, 0]
      .map((shift) => ((c >> shift) & 255) / 255)
      .map((x) => (x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)))
    return 0.2126 * r + 0.7152 * g + 0.0722 * blue
  }
  const x = luminance(a),
    y = luminance(b)
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

export function extractSeeds(pixels: Uint8ClampedArray | Uint8Array, count = 5) {
  const argb: number[] = []
  const step = Math.max(1, Math.ceil(pixels.length / (4 * 16384)))
  for (let i = 0; i + 3 < pixels.length; i += 4 * step) {
    if (pixels[i + 3] < 128) continue
    argb.push(((255 << 24) | (pixels[i] << 16) | (pixels[i + 1] << 8) | pixels[i + 2]) >>> 0)
  }
  if (!argb.length) throw new Error('图片中没有可用的颜色')
  const map = QuantizerCelebi.quantize(argb, 64)
  const fallbackColorARGB = [...map].sort((a, b) => b[1] - a[1])[0][0]
  const colors = Score.score(map, {
    desired: Math.max(1, Math.min(10, Math.round(count))),
    fallbackColorARGB,
  })
  return [...new Set(colors.map(hexFromArgb))]
}

export async function colorsFromImage(input: Blob | string, count = 5) {
  if (typeof document === 'undefined') throw new Error('图片取色需要浏览器环境')
  const url = typeof input === 'string' ? input : URL.createObjectURL(input)
  const image = new Image()
  if (typeof input === 'string' && !url.startsWith('data:')) image.crossOrigin = 'anonymous'
  try {
    image.src = url
    await image.decode()
    const canvas = document.createElement('canvas')
    const size = 96
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) throw new Error('当前设备不支持取色')
    ctx.drawImage(image, 0, 0, size, size)
    return extractSeeds(ctx.getImageData(0, 0, size, size).data, count)
  } finally {
    if (typeof input !== 'string') URL.revokeObjectURL(url)
  }
}
