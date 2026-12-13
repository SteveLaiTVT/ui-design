import { createPalettes, createTheme } from './color.js'
import type { ThemeOptions } from './color.js'
import { materialTokens } from './materials.js'
import { motionScale, spaceScale, typeScale } from './foundations.js'

export function designTokens(options: ThemeOptions = {}) {
  const light = createTheme({ ...options, mode: 'light' })
  const dark = createTheme({ ...options, mode: 'dark' })
  const radius = Object.fromEntries(
    ['xs', 'sm', 'md', 'lg', 'xl'].map((key) => [key, parseInt(light.variables['--lu-radius-' + key])]),
  ) as Record<'xs' | 'sm' | 'md' | 'lg' | 'xl', number>
  return {
    light,
    dark,
    palettes: createPalettes(light.seed),
    space: spaceScale,
    radius,
    typography: typeScale,
    motion: motionScale,
    materials: { light: materialTokens(light), dark: materialTokens(dark) },
  }
}

export function tokenDocument(options: ThemeOptions = {}) {
  const { light, dark, palettes, radius, space, typography, motion } = designTokens(options)
  const group = <T, V>(entries: Record<string, T>, toValue: (v: T) => V) =>
    Object.fromEntries(Object.entries(entries).map(([k, v]) => [k, { $value: toValue(v) }]))
  const color = (hex: string) => ({
    colorSpace: 'srgb',
    components: [1, 3, 5].map((i) => Number((parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(6))),
    alpha: 1,
    hex,
  })
  const px = (value: number) => ({ value, unit: 'px' })
  return {
    $description: 'Luma UI · ' + light.seed,
    color: { $type: 'color', light: group(light.colors, color), dark: group(dark.colors, color) },
    palette: {
      $type: 'color',
      ...Object.fromEntries(Object.entries(palettes).map(([name, p]) => [name, group(p, color)])),
    },
    space: { $type: 'dimension', ...group(space, px) },
    radius: { $type: 'dimension', ...group(radius, px) },
    fontSize: { $type: 'dimension', ...group(typography, (v) => px(v.size)) },
    lineHeight: { $type: 'dimension', ...group(typography, (v) => px(v.line)) },
    fontWeight: { $type: 'number', ...group(typography, (v) => v.weight) },
    duration: {
      $type: 'duration',
      ...group(motion, (v) => ({ value: light.motion === 'reduced' ? 0 : v.duration, unit: 'ms' })),
    },
    easing: {
      $type: 'cubicBezier',
      ...group(motion, (v) => v.easing.slice(13, -1).split(',').map(Number)),
    },
  }
}
