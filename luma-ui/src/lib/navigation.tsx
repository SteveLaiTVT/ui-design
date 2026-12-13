import { useId } from 'react'
import { useSlideSelection } from './gestures.js'
import type { CSSProperties, ReactNode } from 'react'
import { ChevronLeft, ChevronRight, Ellipsis } from 'lucide-react'
import { clsx } from 'clsx'
import * as TabsBase from '@radix-ui/react-tabs'
import { Surface, useControllable } from './core.js'
import type { Size, Shape, Option, ValueProps, Material } from './core.js'

export type NavProps<T extends string = string> = ValueProps<T> & {
  options: ReadonlyArray<Option<T>>
  className?: string
  'aria-label'?: string
}
export interface SegmentedProps<T extends string = string> extends NavProps<T> {
  variant?: 'soft' | 'solid' | 'liquid'
  size?: Size
  shape?: Shape
  name?: string
  disabled?: boolean
}
function useActiveItem<T extends string>({ options, value, defaultValue, onValueChange }: NavProps<T>) {
  const initial = options.find((i) => !i.disabled)?.value
  const [raw, set] = useControllable(
    value,
    defaultValue ?? initial,
    (next) => next !== undefined && onValueChange?.(next),
  )
  const active = options.some((x) => x.value === raw) ? raw : initial
  const index = options.findIndex((x) => x.value === active)
  const style = {
    '--lu-count': Math.max(1, options.length),
    '--lu-index': Math.max(0, index),
  } as CSSProperties
  return { active, set, style }
}

export function Segmented<T extends string = string>({
  variant = 'soft',
  size = 'md',
  shape = 'pill',
  className,
  name,
  disabled,
  'aria-label': label,
  ...props
}: SegmentedProps<T>) {
  const id = useId(),
    { active, set, style } = useActiveItem(props)
  const gesture = useSlideSelection(props.options, set, disabled)
  return (
    <Surface
      {...gesture}
      refraction={9}
      material={variant === 'liquid' ? 'liquid' : 'soft'}
      radius={shape === 'pill' ? 'pill' : 'sm'}
      role="radiogroup"
      aria-label={label}
      className={clsx('lu-segment', className)}
      data-variant={variant}
      data-size={size}
      style={style}
    >
      {active != null && <span aria-hidden className="lu-indicator" />}
      {props.options.map((o) => (
        <label
          key={o.value}
          data-active={active === o.value}
          data-disabled={o.disabled || disabled || undefined}
        >
          <input
            type="radio"
            name={name ?? id}
            checked={active === o.value}
            value={o.value}
            onChange={() => set(o.value)}
            disabled={o.disabled || disabled}
          />
          {o.icon}
          {o.label}
        </label>
      ))}
    </Surface>
  )
}

export interface TabBarProps<T extends string = string> extends NavProps<T> {
  variant?: 'liquid' | 'floating' | 'flat'
  showLabels?: boolean
}
export function TabBar<T extends string = string>({
  className,
  variant = 'liquid',
  showLabels = true,
  'aria-label': label = '底部导航',
  ...props
}: TabBarProps<T>) {
  const { active, set, style } = useActiveItem(props)
  const gesture = useSlideSelection(props.options, set, variant === 'flat')
  return (
    <nav
      aria-label={label}
      className={clsx('lu-tabbar', className)}
      data-variant={variant}
      data-labels={showLabels}
    >
      <Surface
        {...gesture}
        refraction={9}
        material={variant === 'liquid' ? 'liquid' : variant === 'flat' ? 'solid' : 'elevated'}
        tone={variant === 'liquid' ? 'light' : 'auto'}
        radius={variant === 'flat' ? 'none' : 'pill'}
        style={style}
      >
        {variant !== 'flat' && active != null && <span aria-hidden className="lu-indicator" />}
        {props.options.map((o) => (
          <button
            type="button"
            key={o.value}
            disabled={o.disabled}
            aria-current={active === o.value ? 'page' : undefined}
            onClick={() => set(o.value)}
          >
            {o.icon}
            <span className={showLabels ? '' : 'lu-sr-only'}>{o.label}</span>
          </button>
        ))}
      </Surface>
    </nav>
  )
}

export type TabOption<T extends string = string> = Option<T> & { content: ReactNode }
export interface TabsProps<T extends string = string> extends Omit<NavProps<T>, 'options'> {
  options: ReadonlyArray<TabOption<T>>
  variant?: 'underline' | 'pills' | 'segmented'
  size?: Size
  stretch?: boolean
}
export function Tabs<T extends string = string>({
  options,
  className,
  variant = 'underline',
  size = 'md',
  stretch = false,
  'aria-label': label = '选项卡',
  ...props
}: TabsProps<T>) {
  const { active, set } = useActiveItem({ ...props, options })
  return (
    <TabsBase.Root
      className={clsx('lu-tabs', className)}
      value={active}
      onValueChange={(v) => set(v as T)}
      data-variant={variant}
      data-size={size}
      data-stretch={stretch}
    >
      <TabsBase.List aria-label={label} className="lu-tab-list">
        {options.map((tab) => (
          <TabsBase.Trigger key={tab.value} className="lu-tab" value={tab.value} disabled={tab.disabled}>
            {tab.icon}
            {tab.label}
          </TabsBase.Trigger>
        ))}
      </TabsBase.List>
      {options.map((tab) => (
        <TabsBase.Content key={tab.value} className="lu-tab-content" value={tab.value}>
          {tab.content}
        </TabsBase.Content>
      ))}
    </TabsBase.Root>
  )
}

export type TopBarProps = {
  title: ReactNode
  leading?: ReactNode
  trailing?: ReactNode
  align?: 'center' | 'start'
  className?: string
  material?: Material
}
export function TopBar({
  title,
  leading,
  trailing,
  align = 'center',
  material = 'solid',
  className,
}: TopBarProps) {
  return (
    <Surface
      radius="none"
      material={material}
      className={clsx('lu-topbar', className)}
      data-align={align}
    >
      <div>{leading}</div>
      <div className="lu-topbar-title">{title}</div>
      <div>{trailing}</div>
    </Surface>
  )
}

export interface PaginationProps extends ValueProps<number> {
  pages: number
  size?: Size
  variant?: 'solid' | 'tonal' | 'compact'
  className?: string
  'aria-label'?: string
}
export function Pagination({
  pages,
  variant = 'tonal',
  size = 'md',
  value,
  defaultValue = 1,
  onValueChange,
  className,
  'aria-label': label = '分页',
}: PaginationProps) {
  const max = Number.isFinite(pages) ? Math.max(1, Math.floor(pages)) : 1
  const [raw, set] = useControllable(value, defaultValue, onValueChange)
  const page = Number.isFinite(raw) ? Math.min(max, Math.max(1, Math.floor(raw))) : 1
  const items =
    max <= 5
      ? Array.from({ length: max }, (_, i) => i + 1)
      : page <= 3
        ? [1, 2, 3, 4, 0, max]
        : page >= max - 2
          ? [1, 0, max - 3, max - 2, max - 1, max]
          : [1, 0, page - 1, page, page + 1, 0, max]
  return (
    <nav
      className={clsx('lu-pagination', className)}
      data-size={size}
      data-variant={variant}
      aria-label={label}
    >
      <button type="button" disabled={page === 1} aria-label="上一页" onClick={() => set(page - 1)}>
        <ChevronLeft />
      </button>
      {variant === 'compact' ? (
        <output>
          {page} / {max}
        </output>
      ) : (
        items.map((item, index) =>
          item === 0 ? (
            <Ellipsis key={'ellipsis' + index} aria-hidden />
          ) : (
            <button
              type="button"
              key={item}
              aria-label={'第 ' + item + ' 页'}
              aria-current={item === page ? 'page' : undefined}
              onClick={() => set(item)}
            >
              {item}
            </button>
          ),
        )
      )}
      <button type="button" disabled={page === max} aria-label="下一页" onClick={() => set(page + 1)}>
        <ChevronRight />
      </button>
    </nav>
  )
}
