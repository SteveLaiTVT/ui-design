import { forwardRef, useState, useId } from 'react'
import type {
  ImgHTMLAttributes,
  ReactNode,
  CSSProperties,
  HTMLAttributes,
  ButtonHTMLAttributes,
} from 'react'
import { clsx } from 'clsx'
import { ChevronDown, ChevronRight, Inbox, UserRound } from 'lucide-react'
import { useControllable } from './core.js'
import { inertWhen } from './compat.js'
import type { Size, ValueProps, Intent } from './core.js'

export interface AvatarProps extends Omit<
  ImgHTMLAttributes<HTMLImageElement>,
  'size' | 'width' | 'height'
> {
  size?: Size | 'xs' | 'xl' | number
  shape?: 'circle' | 'rounded'
  status?: 'online' | 'offline' | 'away' | 'busy'
  fallback?: ReactNode
}
export const Avatar = forwardRef<HTMLImageElement, AvatarProps>(function Avatar(
  { src, alt = '', size = 'md', shape = 'circle', status, fallback, className, style, onError, ...props },
  ref,
) {
  const [failed, setFailed] = useState<string>()
  return (
    <span
      className={clsx('lu-avatar', className)}
      data-size={typeof size === 'string' ? size : undefined}
      data-shape={shape}
      style={
        {
          '--lu-avatar-size': typeof size === 'number' ? size + 'px' : undefined,
          ...style,
        } as CSSProperties
      }
    >
      {src && failed !== src ? (
        <img
          alt={alt}
          src={src}
          ref={ref}
          onError={(e) => {
            setFailed(src)
            onError?.(e)
          }}
          {...props}
        />
      ) : (
        <span className="lu-avatar-fallback" role={alt ? 'img' : undefined} aria-label={alt || undefined}>
          {fallback ?? (alt ? Array.from(alt)[0] : <UserRound />)}
        </span>
      )}
      {status && (
        <i
          role="img"
          className="lu-status-dot"
          aria-label={{ online: '在线', away: '离开', offline: '离线', busy: '忙碌' }[status]}
          data-status={status}
        />
      )}
    </span>
  )
})
export interface AvatarGroupProps {
  items: ReadonlyArray<AvatarProps>
  max?: number
  size?: AvatarProps['size']
  className?: string
  shape?: AvatarProps['shape']
}
export function AvatarGroup({
  items,
  max = 4,
  size = 'md',
  className,
  shape = 'circle',
}: AvatarGroupProps) {
  const count = Number.isFinite(max) ? Math.max(0, Math.floor(max)) : items.length
  return (
    <div className={clsx('lu-avatar-group', className)}>
      {items.slice(0, count).map((avatar, i) => (
        <Avatar key={i} size={size} shape={shape} {...avatar} />
      ))}
      {items.length > count && (
        <Avatar
          size={size}
          shape={shape}
          alt={'还有 ' + (items.length - count) + ' 人'}
          fallback={'+' + (items.length - count)}
        />
      )}
    </div>
  )
}

export interface ProgressProps extends HTMLAttributes<HTMLDivElement> {
  value: number
  max?: number
  variant?: 'line' | 'ring' | 'meter'
  label?: string
  showValue?: boolean
  size?: Size
  intent?: Intent
  children?: ReactNode
}
export function Progress({
  value,
  max = 100,
  variant = 'line',
  label,
  showValue = false,
  size = 'md',
  intent = 'primary',
  children,
  className,
  style,
  ...props
}: ProgressProps) {
  const safeMax = Number.isFinite(max) && max > 0 ? max : 100
  const safeValue = Number.isFinite(value) ? Math.min(safeMax, Math.max(0, value)) : 0,
    proportion = safeValue / safeMax
  const percent = Math.round(proportion * 100) + '%'
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={safeValue}
      aria-valuemax={safeMax}
      aria-valuemin={0}
      className={clsx('lu-progress', className)}
      data-size={size}
      data-variant={variant}
      data-intent={intent}
      style={{ '--lu-percent': proportion * 100 + '%', ...style } as CSSProperties}
      {...props}
    >
      {variant === 'line' ? (
        <>
          {(label || showValue || children) && (
            <div className="lu-progress-title">
              {children ?? label}
              {showValue && <span>{percent}</span>}
            </div>
          )}
          <div className="lu-progress-line">
            <span />
          </div>
        </>
      ) : (
        <>
          <svg viewBox={variant === 'meter' ? '0 0 100 55' : '0 0 100 100'} aria-hidden>
            <circle
              cx={50}
              cy={50}
              r={44}
              pathLength={100}
              strokeDasharray={variant === 'meter' ? '50 100' : '100 100'}
              transform={variant === 'meter' ? 'rotate(180 50 50)' : undefined}
            />
            {proportion > 0 && (
              <circle
                cx={50}
                cy={50}
                r={44}
                pathLength={100}
                strokeDasharray={(variant === 'meter' ? 50 : 100) * proportion + ' 100'}
                transform={variant === 'meter' ? 'rotate(180 50 50)' : 'rotate(-90 50 50)'}
              />
            )}
          </svg>
          <div>{children ?? (showValue ? percent : null)}</div>
        </>
      )}
    </div>
  )
}
export interface SkeletonProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  width?: CSSProperties['width']
  height?: CSSProperties['height']
  variant?: 'block' | 'text' | 'circle'
  animated?: boolean
}
export function Skeleton({
  width,
  height,
  variant = 'text',
  animated = true,
  className,
  style,
  ...props
}: SkeletonProps) {
  return (
    <div
      className={clsx('lu-skeleton', className)}
      aria-hidden
      data-variant={variant}
      data-animated={animated}
      style={{ width, height, ...style }}
      {...props}
    />
  )
}

export interface EmptyStateProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  title: ReactNode
  description?: ReactNode
  icon?: ReactNode
  action?: ReactNode
  size?: Size
}
export function EmptyState({
  title,
  description,
  action,
  icon = <Inbox />,
  className,
  size = 'md',
  ...props
}: EmptyStateProps) {
  return (
    <div className={clsx('lu-empty', className)} data-size={size} {...props}>
      {icon && <span className="lu-empty-icon">{icon}</span>}
      <strong>{title}</strong>
      {description && <div>{description}</div>}
      {action}
    </div>
  )
}

export interface ListItemProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'title'> {
  title: ReactNode
  description?: ReactNode
  leading?: ReactNode
  trailing?: ReactNode
  arrow?: boolean
  divider?: boolean
  size?: Size
}
export const ListItem = forwardRef<HTMLButtonElement, ListItemProps>(function ListItem(
  {
    title,
    description,
    leading,
    trailing,
    arrow = true,
    divider,
    size = 'md',
    type = 'button',
    className,
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={clsx('lu-list-item', className)}
      data-divider={divider}
      data-size={size}
      {...props}
    >
      {leading}
      <span className="lu-item-main">
        <span>{title}</span>
        {description && <small>{description}</small>}
      </span>
      {trailing && <span className="lu-item-end">{trailing}</span>}
      {arrow && <ChevronRight className="lu-arrow" aria-hidden />}
    </button>
  )
})

export type AccordionItem = { value: string; title: ReactNode; content: ReactNode; disabled?: boolean }
export interface AccordionProps extends ValueProps<string[]> {
  items: ReadonlyArray<AccordionItem>
  variant?: 'line' | 'cards' | 'soft'
  multiple?: boolean
  className?: string
}
export function Accordion({
  items,
  variant = 'line',
  multiple = false,
  value,
  defaultValue = [],
  onValueChange,
  className,
}: AccordionProps) {
  const [open, set] = useControllable(value, defaultValue, onValueChange)
  const id = useId()
  return (
    <div className={clsx('lu-accordion', className)} data-variant={variant}>
      {items.map(({ value: key, title, content, disabled }, i) => {
        const expanded = open.includes(key),
          heading = id + 'h' + i,
          panel = id + 'p' + i
        return (
          <div key={key} className="lu-accordion-item">
            <button
              type="button"
              id={heading}
              aria-expanded={expanded}
              aria-controls={panel}
              disabled={disabled}
              onClick={() =>
                set(expanded ? open.filter((k) => k !== key) : multiple ? [...open, key] : [key])
              }
            >
              {title}
              <ChevronDown />
            </button>
            <div
              role="region"
              aria-labelledby={heading}
              data-open={expanded}
              id={panel}
              {...inertWhen(!expanded)}
            >
              <div>
                <div>{content}</div>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
