import { forwardRef, useMemo } from 'react'
import type { ButtonHTMLAttributes, CSSProperties, HTMLAttributes, ReactNode } from 'react'
import { clsx } from 'clsx'
import { LoaderCircle, X } from 'lucide-react'
import type { CheckedProps, Intent, Size, Shape } from './core.js'
import { useControllable } from './core.js'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'solid' | 'tonal' | 'outline' | 'ghost' | 'liquid' | 'elevated'
  intent?: Intent
  size?: Size
  shape?: Shape
  leading?: ReactNode
  trailing?: ReactNode
  loading?: boolean
  block?: boolean
}
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    children,
    type = 'button',
    size = 'md',
    variant = 'solid',
    intent = 'primary',
    shape = 'pill',
    leading,
    trailing,
    loading,
    block,
    disabled,
    className,
    ...rest
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={clsx('lu-btn', 'lu-press', { 'lu-block': block }, className)}
      data-variant={variant}
      data-intent={intent}
      data-size={size}
      data-shape={shape}
      aria-busy={loading || undefined}
      disabled={disabled || loading}
      {...rest}
    >
      {loading ? <LoaderCircle className="lu-spin" aria-hidden /> : leading}
      {children}
      {!loading && trailing}
    </button>
  )
})

export type IconButtonProps = Omit<ButtonProps, 'leading' | 'trailing' | 'block'> & {
  'aria-label': string
}
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { className, variant = 'tonal', intent = 'neutral', ...rest },
  ref,
) {
  return (
    <Button
      ref={ref}
      className={clsx('lu-icon-btn', className)}
      variant={variant}
      intent={intent}
      {...rest}
    />
  )
})

export interface ChipProps
  extends CheckedProps, Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange'> {
  variant?: 'tonal' | 'solid' | 'outline'
  size?: Size
  icon?: ReactNode
  onRemove?: () => void
  removeLabel?: string
}
export const Chip = forwardRef<HTMLButtonElement, ChipProps>(function Chip(
  {
    checked,
    defaultChecked = false,
    onCheckedChange,
    onClick,
    size = 'md',
    variant = 'tonal',
    icon,
    onRemove,
    removeLabel = '移除',
    children,
    className,
    disabled,
    type = 'button',
    ...props
  },
  ref,
) {
  const [active, set] = useControllable(checked, defaultChecked, onCheckedChange)
  return (
    <span
      className={clsx('lu-chip', className)}
      data-variant={variant}
      data-size={size}
      data-checked={active}
      data-disabled={disabled || undefined}
    >
      <button
        type={type}
        disabled={disabled}
        ref={ref}
        aria-pressed={active}
        onClick={(event) => {
          onClick?.(event)
          if (!event.defaultPrevented) set(!active)
        }}
        {...props}
      >
        {icon}
        {children}
      </button>
      {onRemove && (
        <button type="button" disabled={disabled} aria-label={removeLabel} onClick={onRemove}>
          <X />
        </button>
      )}
    </span>
  )
})

export interface TagProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'tonal' | 'solid' | 'outline'
  intent?: Intent
  size?: Size
  shape?: Shape
}
export const Tag = forwardRef<HTMLSpanElement, TagProps>(function Tag(
  { variant = 'tonal', intent = 'primary', size = 'md', shape = 'rounded', className, ...props },
  ref,
) {
  return (
    <span
      ref={ref}
      className={clsx('lu-tag', className)}
      data-size={size}
      data-variant={variant}
      data-shape={shape}
      data-intent={intent}
      {...props}
    />
  )
})
export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  count?: number
  max?: number
  dot?: boolean
  showZero?: boolean
  intent?: Intent
}
export function Badge({
  children,
  count,
  max = 99,
  dot = false,
  showZero = false,
  intent = 'danger',
  className,
  ...props
}: BadgeProps) {
  const visible = dot || (count !== undefined && (showZero || count > 0))
  const text = useMemo(
    () => (count !== undefined && count > max ? max + '+' : String(count ?? '')),
    [count, max],
  )
  return (
    <span className={clsx('lu-badge', className)} data-intent={intent} {...props}>
      {children}
      {visible && (
        <span
          role="img"
          className="lu-badge-mark"
          data-floating={!!children}
          data-dot={dot}
          aria-label={dot ? '有更新' : String(count)}
        >
          {dot ? null : text}
        </span>
      )}
    </span>
  )
}

export function Spinner({
  size = 22,
  className,
  style,
  label = '加载中',
  ...rest
}: HTMLAttributes<HTMLSpanElement> & { size?: number; label?: string }) {
  return (
    <span
      role="status"
      aria-label={label}
      className={clsx('lu-spinner', className)}
      style={{ '--lu-spinner-size': size + 'px', ...style } as CSSProperties}
      {...rest}
    >
      <LoaderCircle aria-hidden className="lu-spin" />
    </span>
  )
}
