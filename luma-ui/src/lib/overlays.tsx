import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { ReactElement, ReactNode } from 'react'
import * as DialogBase from '@radix-ui/react-dialog'
import * as PopoverBase from '@radix-ui/react-popover'
import * as Dropdown from '@radix-ui/react-dropdown-menu'
import * as TooltipBase from '@radix-ui/react-tooltip'
import { Check, ChevronDown, CircleAlert, CircleCheck, CircleX, Info, X } from 'lucide-react'
import { clsx } from 'clsx'
import type { Material, Option, Size, ValueProps } from './core.js'
import { Surface, ThemeContainer, useControllable, useThemeAttributes } from './core.js'
import { IconButton } from './actions.js'
import { useSheetPull } from './gestures.js'

type Openable = {
  trigger?: ReactElement
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
}
export type DialogProps = Openable & {
  title: ReactNode
  description?: ReactNode
  children?: ReactNode
  footer?: ReactNode
  variant?: 'dialog' | 'bottom' | 'side'
  material?: Material
  className?: string
  showClose?: boolean
  closeLabel?: string
  size?: Size
  preventOutsideClose?: boolean
  swipeToClose?: boolean
  onOpenAutoFocus?: (event: Event) => void
  onCloseAutoFocus?: (event: Event) => void
}
export function Dialog({
  title,
  description,
  children,
  footer,
  trigger,
  variant = 'dialog',
  material = 'solid',
  className,
  showClose = true,
  closeLabel = '关闭',
  size = 'md',
  preventOutsideClose,
  onOpenAutoFocus,
  onCloseAutoFocus,
  swipeToClose = true,
  ...state
}: DialogProps) {
  const attrs = useThemeAttributes()
  const previousFocus = useRef<HTMLElement | null>(null)
  const [open, setOpen] = useControllable(state.open, state.defaultOpen ?? false, state.onOpenChange)
  const draggable = variant === 'bottom' && swipeToClose && !preventOutsideClose
  const pull = useSheetPull(draggable, () => setOpen(false))
  return (
    <DialogBase.Root open={open} onOpenChange={setOpen}>
      {trigger && <DialogBase.Trigger asChild>{trigger}</DialogBase.Trigger>}
      <DialogBase.Portal>
        <DialogBase.Overlay {...attrs} className="lu-theme lu-overlay" />
        <DialogBase.Content
          asChild
          onOpenAutoFocus={(e) => {
            previousFocus.current =
              document.activeElement instanceof HTMLElement ? document.activeElement : null
            onOpenAutoFocus?.(e)
          }}
          onCloseAutoFocus={(e) => {
            onCloseAutoFocus?.(e)
            const previous = previousFocus.current
            if (!trigger && !e.defaultPrevented && previous?.isConnected && previous !== document.body) {
              e.preventDefault()
              previous.focus({ preventScroll: true })
            }
          }}
          onInteractOutside={preventOutsideClose ? (e) => e.preventDefault() : undefined}
          {...(!description ? { 'aria-describedby': undefined } : {})}
        >
          <Surface
            {...attrs}
            className={clsx('lu-theme lu-dialog', className)}
            material={material}
            data-variant={variant}
            data-size={size}
            radius="xl"
          >
            <div className="lu-dialog-head" data-draggable={draggable || undefined} {...pull}>
              {draggable && <span className="lu-sheet-handle" aria-hidden />}
              <DialogBase.Title className="lu-dialog-title">{title}</DialogBase.Title>
              {showClose && (
                <DialogBase.Close asChild>
                  <IconButton variant="tonal" className="lu-close" size="sm" aria-label={closeLabel}>
                    <X />
                  </IconButton>
                </DialogBase.Close>
              )}
            </div>
            {description && (
              <DialogBase.Description className="lu-dialog-desc">{description}</DialogBase.Description>
            )}
            {children != null && <div className="lu-dialog-body">{children}</div>}
            {footer && <div className="lu-dialog-footer">{footer}</div>}
          </Surface>
        </DialogBase.Content>
      </DialogBase.Portal>
    </DialogBase.Root>
  )
}
export const DialogClose = DialogBase.Close
export type SheetProps = Omit<DialogProps, 'variant'> & { side?: 'bottom' | 'right' }
export function Sheet({ side = 'bottom', ...props }: SheetProps) {
  return <Dialog variant={side === 'right' ? 'side' : 'bottom'} {...props} />
}

type FloatingProps = {
  trigger: ReactElement
  children: ReactNode
  side?: 'top' | 'right' | 'bottom' | 'left'
  className?: string
}
export type PopoverProps = Openable &
  FloatingProps & {
    align?: 'start' | 'center' | 'end'
    material?: Material
    'aria-label'?: string
  }
export function Popover({
  trigger,
  side = 'bottom',
  align = 'center',
  className,
  material = 'elevated',
  children,
  'aria-label': label,
  ...state
}: PopoverProps) {
  const attrs = useThemeAttributes()
  return (
    <PopoverBase.Root {...state}>
      <PopoverBase.Trigger asChild>{trigger}</PopoverBase.Trigger>
      <PopoverBase.Portal>
        <PopoverBase.Content
          asChild
          side={side}
          align={align}
          sideOffset={9}
          collisionPadding={12}
          aria-label={label}
        >
          <Surface
            {...attrs}
            material={material}
            radius="md"
            className={clsx('lu-theme lu-popover', className)}
          >
            {children}
          </Surface>
        </PopoverBase.Content>
      </PopoverBase.Portal>
    </PopoverBase.Root>
  )
}
export const PopoverClose = PopoverBase.Close

export type TooltipProps = FloatingProps & { delay?: number }
export function Tooltip({ trigger, children, side = 'top', className, delay = 280 }: TooltipProps) {
  const attrs = useThemeAttributes()
  return (
    <TooltipBase.Provider delayDuration={delay}>
      <TooltipBase.Root>
        <TooltipBase.Trigger asChild>{trigger}</TooltipBase.Trigger>
        <TooltipBase.Portal>
          <TooltipBase.Content
            {...attrs}
            className={clsx('lu-theme lu-tooltip', className)}
            side={side}
            sideOffset={7}
            collisionPadding={8}
          >
            {children}
            <TooltipBase.Arrow className="lu-tooltip-arrow" />
          </TooltipBase.Content>
        </TooltipBase.Portal>
      </TooltipBase.Root>
    </TooltipBase.Provider>
  )
}

export type MenuItem = {
  label: ReactNode
  icon?: ReactNode
  key: string
  disabled?: boolean
  danger?: boolean
  divider?: boolean
  onSelect?: () => void
}
export type MenuProps = Openable & {
  trigger: ReactElement
  items: ReadonlyArray<MenuItem>
  align?: 'start' | 'center' | 'end'
  className?: string
  onAction?: (key: string) => void
}
export function Menu({ items, trigger, align = 'end', className, onAction, ...state }: MenuProps) {
  const attrs = useThemeAttributes()
  return (
    <Dropdown.Root modal={false} {...state}>
      <Dropdown.Trigger asChild>{trigger}</Dropdown.Trigger>
      <Dropdown.Portal>
        <div role="region" aria-label="操作菜单">
          <Dropdown.Content
            {...attrs}
            align={align}
            collisionPadding={10}
            sideOffset={8}
            className={clsx('lu-theme lu-menu', className)}
          >
            {items.map((item) => (
              <Dropdown.Item
                key={item.key}
                disabled={item.disabled}
                data-danger={item.danger}
                data-divider={item.divider}
                className="lu-menu-item"
                onSelect={() => {
                  item.onSelect?.()
                  onAction?.(item.key)
                }}
              >
                {item.icon}
                {item.label}
              </Dropdown.Item>
            ))}
          </Dropdown.Content>
        </div>
      </Dropdown.Portal>
    </Dropdown.Root>
  )
}
export interface SelectProps<T extends string = string> extends ValueProps<T>, Omit<Openable, 'trigger'> {
  options: ReadonlyArray<Option<T>>
  label?: ReactNode
  placeholder?: string
  size?: Size
  variant?: 'outline' | 'filled' | 'underline'
  className?: string
  name?: string
  disabled?: boolean
  'aria-label'?: string
}
export function Select<T extends string = string>({
  options,
  placeholder = '请选择',
  label,
  size = 'md',
  variant = 'outline',
  name,
  className,
  disabled,
  'aria-label': aria,
  value,
  defaultValue,
  onValueChange,
  ...state
}: SelectProps<T>) {
  const attrs = useThemeAttributes()
  const id = useId()
  const [selected, set] = useControllable<T | undefined>(
    value,
    defaultValue,
    (v) => v !== undefined && onValueChange?.(v),
  )
  const current = options.find((item) => item.value === selected)
  return (
    <div
      className={clsx('lu-field lu-select', className)}
      data-size={size}
      data-variant={variant}
      data-disabled={disabled || undefined}
    >
      {label && <label htmlFor={id}>{label}</label>}
      {name && <input type="hidden" name={name} value={current?.value ?? ''} disabled={disabled} />}
      <Dropdown.Root modal={false} {...state}>
        <Dropdown.Trigger
          type="button"
          id={id}
          className="lu-field-box"
          aria-labelledby={id + '-name ' + id + '-value'}
          disabled={disabled}
        >
          <span id={id + '-name'} className="lu-sr-only">
            {aria ?? label ?? ''}
          </span>
          {current?.icon}
          <span id={id + '-value'} data-placeholder={!current}>
            {current?.label ?? placeholder}
          </span>
          <ChevronDown />
        </Dropdown.Trigger>
        <Dropdown.Portal>
          <div role="region" aria-label={aria ?? '可选项目'}>
            <Dropdown.Content
              {...attrs}
              align="start"
              sideOffset={6}
              collisionPadding={10}
              className="lu-theme lu-menu lu-select-menu"
            >
              <Dropdown.RadioGroup value={selected} onValueChange={(v) => set(v as T)}>
                {options.map((item) => (
                  <Dropdown.RadioItem
                    key={item.value}
                    value={item.value}
                    disabled={item.disabled}
                    className="lu-menu-item"
                  >
                    {item.icon}
                    {item.label}
                    <Dropdown.ItemIndicator>
                      <Check />
                    </Dropdown.ItemIndicator>
                  </Dropdown.RadioItem>
                ))}
              </Dropdown.RadioGroup>
            </Dropdown.Content>
          </div>
        </Dropdown.Portal>
      </Dropdown.Root>
    </div>
  )
}

const statusIcons = { success: CircleCheck, info: Info, danger: CircleX, warning: CircleAlert }
export type StatusIntent = keyof typeof statusIcons
export type AlertProps = {
  intent?: StatusIntent
  title: ReactNode
  description?: ReactNode
  variant?: 'tonal' | 'outline' | 'solid'
  onClose?: () => void
  action?: ReactNode
  className?: string
}
export function Alert({
  intent = 'info',
  title,
  description,
  variant = 'tonal',
  action,
  onClose,
  className,
}: AlertProps) {
  const Mark = statusIcons[intent]
  return (
    <div
      role={intent === 'danger' ? 'alert' : 'status'}
      className={clsx('lu-alert', className)}
      data-intent={intent}
      data-variant={variant}
    >
      <Mark aria-hidden />
      <div>
        <strong>{title}</strong>
        {description && <div>{description}</div>}
        {action}
      </div>
      {onClose && (
        <button type="button" className="lu-alert-close" aria-label="关闭提示" onClick={onClose}>
          <X />
        </button>
      )}
    </div>
  )
}

export type ToastOptions = {
  message: ReactNode
  intent?: StatusIntent
  duration?: number
  action?: { label: ReactNode; onClick: () => void }
}
type ToastData = Required<Pick<ToastOptions, 'duration' | 'intent'>> & ToastOptions & { id: number }
type ToastAPI = { toast: (options: string | ToastOptions) => number; dismiss: (id?: number) => void }
const ToastContext = createContext<ToastAPI | null>(null)
export function useToast() {
  const api = useContext(ToastContext)
  if (!api) throw new Error('useToast 需要放在 ToastProvider 中使用')
  return api
}
export type ToastProps = ToastOptions & { onDismiss?: () => void; className?: string }
export function Toast({
  intent = 'success',
  message,
  action,
  duration = 0,
  onDismiss,
  className,
}: ToastProps) {
  const [hover, setHover] = useState(false),
    [focused, setFocused] = useState(false)
  const Mark = statusIcons[intent]
  const latest = useRef(onDismiss)
  useEffect(() => {
    latest.current = onDismiss
  }, [onDismiss])
  useEffect(() => {
    if (hover || focused || duration <= 0) return
    const timer = setTimeout(() => latest.current?.(), duration)
    return () => clearTimeout(timer)
  }, [hover, focused, duration, message])
  return (
    <div
      className={clsx('lu-toast', className)}
      data-intent={intent}
      role={intent === 'danger' ? 'alert' : 'status'}
      onPointerEnter={(e) => {
        if (e.pointerType !== 'touch') setHover(true)
      }}
      onPointerLeave={() => setHover(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
    >
      <Mark />
      <span>{message}</span>
      {action && (
        <button
          type="button"
          onClick={() => {
            action.onClick()
            onDismiss?.()
          }}
        >
          {action.label}
        </button>
      )}
      {onDismiss && (
        <button type="button" className="lu-toast-close" aria-label="关闭提示" onClick={onDismiss}>
          <X />
        </button>
      )}
    </div>
  )
}
export function ToastProvider({
  children,
  position = 'bottom',
  duration = 2600,
  limit = 3,
}: {
  children: ReactNode
  position?: 'top' | 'bottom'
  duration?: number
  limit?: number
}) {
  const counter = useRef(0)
  const [queue, set] = useState<ToastData[]>([])
  const toast = useCallback<ToastAPI['toast']>(
    (config) => {
      const props = typeof config === 'string' ? { message: config } : config
      const data: ToastData = {
        ...props,
        id: ++counter.current,
        intent: props.intent ?? 'success',
        duration: props.duration ?? duration,
      }
      set((list) => [...list, data].slice(-Math.max(1, limit)))
      return data.id
    },
    [duration, limit],
  )
  const dismiss = useCallback(
    (id?: number) => set((list) => (id == null ? [] : list.filter((item) => item.id !== id))),
    [],
  )
  return (
    <ToastContext.Provider value={{ toast, dismiss }}>
      {children}
      {queue.length > 0 &&
        typeof document !== 'undefined' &&
        createPortal(
          <ThemeContainer className="lu-toasts" data-position={position}>
            {queue.map((item) => (
              <Toast key={item.id} {...item} onDismiss={() => dismiss(item.id)} />
            ))}
          </ThemeContainer>,
          document.body,
        )}
    </ToastContext.Provider>
  )
}
