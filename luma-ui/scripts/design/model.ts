export type PaintSpec = { hex: string; alpha: number; darkAlpha?: number; token?: string }
export type ShadowSpec = {
  color: PaintSpec
  x: number
  y: number
  blur: number
  spread: number
  inset: boolean
}
export type FrameSpec = {
  name: string
  x: number
  y: number
  w: number
  h: number
  fill?: PaintSpec
  gradient?: { from: PaintSpec; to: PaintSpec }
  stroke?: { width: number; color: PaintSpec }
  opacity?: number
  radius?: number[]
  radiusModes?: Partial<Record<'compact' | 'rounded', number[]>>
  shadow?: ShadowSpec[]
  blur?: number
  children?: FrameSpec[]
  clip?: boolean
  text?: { content: string; size: number; weight: number; tracking: number }
  icon?: string
  iconTints?: Record<string, string>
  image?: string
}
export type VariantSpec = { props: Record<string, string>; content: FrameSpec }
export type ComponentSpec = {
  id: string
  title: string
  group: string
  description: string
  variants: VariantSpec[]
}
export type ScreenSpec = { id: string; title: string; content: FrameSpec }
export type DesignSpec = {
  screens?: ScreenSpec[]
  version: string
  light: Record<string, string>
  dark: Record<string, string>
  images: Record<string, string>
  components: ComponentSpec[]
}

export type LayoutSpec = {
  w: number
  h: number
  cells: Array<{ x: number; y: number; w: number; h: number; pos: { x: number; y: number } }>
}
