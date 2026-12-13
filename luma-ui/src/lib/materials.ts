import type { ColorMode, LumaTheme, Material } from './color.js'

const shadowScale = {
  light: {
    sm: '0 2px 5px -2px rgba(29,32,50,.12), 0 1px 2px rgba(29,32,50,.035)',
    md: '0 8px 26px -6px rgba(24,29,58,.1), 0 2px 6px -2px rgba(29,32,50,.055), 0 0 0 1px rgba(34,40,66,.045)',
    lg: '0 22px 82px -14px rgba(24,27,46,.2),0 4px 12px rgba(24,25,48,.04)',
  },
  dark: {
    sm: '0 2px 6px #0002',
    md: '0 8px 30px -5px #0003,0 1px 5px #0001,0 0 0 1px #ffffff12',
    lg: '0 22px 82px -14px #0008,0 4px 12px #0002',
  },
} as const

export const glassEdge =
  'inset 0 1px 0 rgba(255,255,255,.62),inset 1px 0 1px rgba(255,255,255,.31),inset -1px -1px 1px rgba(255,255,255,.33),inset 0 0 8px rgba(255,255,255,.13)'
export const glassShadow = '0 6px 18px -8px rgba(26,30,62,.2)'
export const frostShadow = 'inset 0 0 0 1px #ffffff26,0 4px 16px -8px #0a102833'

export function surfaceVars(mode: ColorMode) {
  const shadow = shadowScale[mode]
  return {
    '--lu-shadow-sm': shadow.sm,
    '--lu-shadow-md': shadow.md,
    '--lu-shadow-lg': shadow.lg,
    '--lu-glint': glassEdge,
    '--lu-shadow-glass': glassShadow,
    '--lu-shadow-frosted': frostShadow,
  }
}

export interface MaterialRecipe {
  fill: string
  opacity: number
  stroke?: string
  shadow?: string
  blur?: number
  saturation?: number
  edge?: string
  refraction?: { default: number; maximum: number }
  pointerHighlight?: boolean
}
export function materialTokens(theme: LumaTheme): Record<Material, MaterialRecipe> {
  const { colors, variables, transparency, motion } = theme
  const opaque = transparency === 'reduced'
  const strength = parseFloat(variables['--lu-glass-fill']) / 100
  const blur = parseFloat(variables['--lu-glass-blur'])
  return {
    solid: { fill: colors.surface, opacity: 1 },
    soft: { fill: colors.subtle, opacity: 1 },
    outline: { fill: colors.surface, opacity: 1, stroke: colors.line },
    elevated: { fill: colors.raised, opacity: 1, shadow: shadowScale[theme.mode].md },
    frosted: {
      fill: colors.raised,
      opacity: Math.min(1, Number((strength + 0.22).toFixed(3))),
      blur,
      saturation: opaque ? 1 : 1.55,
      shadow: frostShadow,
    },
    liquid: {
      fill: colors.raised,
      opacity: strength,
      blur: Number((blur * 0.78).toFixed(2)),
      saturation: opaque ? 1 : 1.6,
      edge: glassEdge,
      shadow: glassShadow,
      refraction: { default: 0, maximum: opaque ? 0 : 32 },
      pointerHighlight: !opaque && motion !== 'reduced',
    },
  }
}
