import { forwardRef } from 'react'
import type { CSSProperties, HTMLAttributes } from 'react'
import { clsx } from 'clsx'

export const spaceScale = {
  0: 0,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  12: 48,
  16: 64,
} as const
export type SpaceStep = keyof typeof spaceScale
export const typeScale = {
  display: { size: 34, line: 44, weight: 720, tracking: -0.04 },
  heading: { size: 26, line: 36, weight: 680, tracking: -0.03 },
  title: { size: 20, line: 28, weight: 650, tracking: -0.02 },
  subtitle: { size: 17, line: 25, weight: 600, tracking: -0.01 },
  body: { size: 15, line: 24, weight: 400, tracking: 0 },
  label: { size: 14, line: 20, weight: 550, tracking: 0 },
  caption: { size: 12, line: 18, weight: 440, tracking: 0 },
} as const
export type TypeRole = keyof typeof typeScale
export const motionScale = {
  fast: { duration: 160, easing: 'cubic-bezier(.2,.75,.27,1)' },
  normal: { duration: 280, easing: 'cubic-bezier(.2,.75,.27,1)' },
  spring: { duration: 280, easing: 'cubic-bezier(.18,.89,.28,1.14)' },
} as const
export interface TextProps extends HTMLAttributes<HTMLElement> {
  as?: 'span' | 'p' | 'div' | 'h1' | 'h2' | 'h3' | 'h4' | 'strong' | 'small' | 'em'
  variant?: TypeRole
  tone?:
    'ink' | 'secondary-ink' | 'muted-ink' | 'primary-ink' | 'success' | 'warning' | 'danger' | 'inherit'
  lines?: number
}
export function Text({
  as: Element = 'span',
  variant = 'body',
  tone = 'inherit',
  lines,
  style,
  className,
  ...props
}: TextProps) {
  const spec = typeScale[variant]
  const size = spec.size / 16 + 'rem'
  const variables: CSSProperties = {
    fontSize: size,
    fontWeight: spec.weight,
    lineHeight: spec.line / spec.size,
    letterSpacing: spec.tracking + 'em',
    margin: 0,
    color: tone === 'inherit' ? 'inherit' : 'var(--lu-' + tone + ')',
    ...(lines && lines > 0
      ? ({
          display: '-webkit-box',
          WebkitLineClamp: lines,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
        } as CSSProperties)
      : {}),
  }
  return <Element {...props} className={clsx('lu-text', className)} style={{ ...variables, ...style }} />
}
export interface StackProps extends HTMLAttributes<HTMLDivElement> {
  direction?: 'row' | 'column'
  gap?: SpaceStep
  align?: CSSProperties['alignItems']
  justify?: CSSProperties['justifyContent']
  wrap?: boolean
}
export const Stack = forwardRef<HTMLDivElement, StackProps>(function Stack(
  { direction = 'column', gap = 3, align, justify, wrap, style, className, ...props },
  ref,
) {
  return (
    <div
      {...props}
      ref={ref}
      className={clsx('lu-stack', className)}
      style={{
        display: 'flex',
        minWidth: 0,
        flexDirection: direction,
        gap: spaceScale[gap],
        alignItems: align,
        justifyContent: justify,
        flexWrap: wrap ? 'wrap' : undefined,
        ...style,
      }}
    />
  )
})
