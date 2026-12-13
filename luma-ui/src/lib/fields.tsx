import { forwardRef, useId, useRef, useState } from 'react'
import type { CSSProperties, InputHTMLAttributes, TextareaHTMLAttributes, ReactNode } from 'react'
import { clsx } from 'clsx'
import { CircleCheck, Search, X } from 'lucide-react'
import type { Size, ValueProps } from './core.js'
import { combineRef, useControllable } from './core.js'

type SharedFieldProps = {
  size?: Size
  variant?: 'outline' | 'filled' | 'underline'
  label?: ReactNode
  hint?: ReactNode
  error?: ReactNode
  success?: boolean
  wrapperClassName?: string
}
export interface InputProps
  extends
    SharedFieldProps,
    Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'prefix' | 'value' | 'defaultValue'>,
    ValueProps<string> {
  leading?: ReactNode
  trailing?: ReactNode
  clearable?: boolean
  clearLabel?: string
  shape?: 'rounded' | 'pill'
}
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    size = 'md',
    variant = 'outline',
    label,
    hint,
    error,
    success,
    id,
    disabled,
    required,
    readOnly,
    value,
    defaultValue = '',
    onChange,
    onValueChange,
    leading,
    trailing,
    clearable,
    clearLabel = '清空',
    shape = 'rounded',
    wrapperClassName,
    ...props
  },
  ref,
) {
  const auto = useId(),
    inputId = id ?? auto,
    desc = inputId + '-hint'
  const inner = useRef<HTMLInputElement>(null)
  const [text, set] = useControllable(value, defaultValue, onValueChange)
  return (
    <div
      className={clsx('lu-field', wrapperClassName)}
      data-size={size}
      data-shape={shape}
      data-variant={variant}
      data-disabled={disabled || undefined}
      data-error={!!error}
    >
      {label != null && (
        <label htmlFor={inputId}>
          {label}
          {required && <span aria-hidden> *</span>}
        </label>
      )}
      <div
        className="lu-field-box"
        onClick={(e) => {
          if (e.currentTarget === e.target) inner.current?.focus()
        }}
      >
        {leading}
        <input
          ref={combineRef(ref, inner)}
          id={inputId}
          value={text}
          disabled={disabled}
          required={required}
          readOnly={readOnly}
          aria-invalid={!!error || undefined}
          aria-describedby={error || hint ? desc : undefined}
          onChange={(e) => {
            onChange?.(e)
            if (!e.defaultPrevented) set(e.currentTarget.value)
          }}
          {...props}
        />
        {clearable && !!text && !readOnly && !disabled && (
          <button
            type="button"
            aria-label={clearLabel}
            className="lu-clear"
            onClick={() => {
              set('')
              inner.current?.focus()
            }}
          >
            <X aria-hidden />
          </button>
        )}
        {success && !error && <CircleCheck className="lu-field-ok" aria-label="有效" />}
        {trailing}
      </div>
      {(error || hint) && (
        <div className="lu-field-hint" id={desc} role={error ? 'alert' : undefined}>
          {error || hint}
        </div>
      )}
    </div>
  )
})

export type SearchBarProps = Omit<InputProps, 'type'> & { onSearch?: (term: string) => void }
export const SearchBar = forwardRef<HTMLInputElement, SearchBarProps>(function SearchBar(
  { onSearch, onKeyDown, ...props },
  ref,
) {
  return (
    <Input
      type="search"
      placeholder="搜索"
      leading={<Search />}
      enterKeyHint="search"
      variant="filled"
      shape="pill"
      clearable
      {...props}
      ref={ref}
      onKeyDown={(event) => {
        onKeyDown?.(event)
        if (
          !event.defaultPrevented &&
          event.key === 'Enter' &&
          !event.nativeEvent.isComposing &&
          onSearch
        ) {
          event.preventDefault()
          onSearch(event.currentTarget.value.trim())
        }
      }}
    />
  )
})

export interface TextareaProps
  extends
    SharedFieldProps,
    Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'value' | 'defaultValue'>,
    ValueProps<string> {
  showCount?: boolean
}
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  {
    size = 'md',
    variant = 'outline',
    label,
    hint,
    error,
    id,
    disabled,
    value,
    defaultValue = '',
    onChange,
    onValueChange,
    wrapperClassName,
    showCount,
    maxLength,
    rows = 3,
    success,
    ...props
  },
  ref,
) {
  const auto = useId(),
    inputId = id ?? auto,
    desc = inputId + '-hint'
  const [text, set] = useControllable(value, defaultValue, onValueChange)
  return (
    <div
      className={clsx('lu-field lu-multiline', wrapperClassName)}
      data-size={size}
      data-variant={variant}
      data-disabled={disabled || undefined}
      data-error={!!error}
    >
      {label != null && <label htmlFor={inputId}>{label}</label>}
      <div className="lu-field-box">
        <textarea
          ref={ref}
          id={inputId}
          value={text}
          maxLength={maxLength}
          rows={rows}
          disabled={disabled}
          aria-invalid={!!error || undefined}
          aria-describedby={error || hint || showCount ? desc : undefined}
          onChange={(e) => {
            onChange?.(e)
            if (!e.defaultPrevented) set(e.currentTarget.value)
          }}
          {...props}
        />
        {success && !error && <CircleCheck className="lu-field-ok" aria-label="有效" />}
      </div>
      {(error || hint || showCount) && (
        <div className="lu-field-hint" id={desc}>
          <span role={error ? 'alert' : undefined}>{error || hint}</span>
          {showCount && (
            <span className="lu-field-count">
              {text.length}
              {maxLength !== undefined && ' / ' + maxLength}
            </span>
          )}
        </div>
      )}
    </div>
  )
})

export interface PinInputProps extends ValueProps<string> {
  length?: number
  size?: Size
  variant?: 'outline' | 'filled' | 'underline'
  masked?: boolean
  autoFocus?: boolean
  disabled?: boolean
  invalid?: boolean
  name?: string
  'aria-label'?: string
  className?: string
  onComplete?: (code: string) => void
}
export const PinInput = forwardRef<HTMLInputElement, PinInputProps>(function PinInput(
  {
    length = 6,
    size = 'md',
    variant = 'outline',
    masked = false,
    invalid,
    disabled,
    name,
    autoFocus,
    'aria-label': label = '验证码',
    value,
    defaultValue = '',
    onValueChange,
    onComplete,
    className,
  },
  ref,
) {
  const digits = Number.isFinite(length) ? Math.max(1, Math.min(12, Math.floor(length))) : 6
  const clean = (v: string) =>
    v
      .normalize('NFKC')
      .replace(/[^0-9]/g, '')
      .slice(0, digits)
  const [raw, set] = useControllable(value, defaultValue, onValueChange)
  const code = clean(raw)
  const [caret, move] = useState<number | null>(null)
  const inner = useRef<HTMLInputElement>(null)
  const update = (next: string) => {
    set(next)
    if (next !== code && next.length === digits) onComplete?.(next)
  }
  return (
    <div
      data-size={size}
      data-variant={variant}
      data-disabled={disabled || undefined}
      data-error={invalid || undefined}
      className={clsx('lu-pin', className)}
      style={{ '--lu-length': digits } as CSSProperties}
    >
      <input
        ref={combineRef(ref, inner)}
        type={masked ? 'password' : 'text'}
        autoComplete="one-time-code"
        name={name}
        aria-label={label}
        autoFocus={autoFocus}
        aria-invalid={invalid || undefined}
        inputMode="numeric"
        pattern={'[0-9]{' + digits + '}'}
        disabled={disabled}
        value={code}
        onSelect={(e) => move(e.currentTarget.selectionStart)}
        onBlur={() => move(null)}
        onClick={(e) => {
          const field = e.currentTarget
          const cells = [...field.parentElement!.querySelectorAll('span')]
          const index = cells.findIndex((cell) => e.clientX <= cell.getBoundingClientRect().right)
          const at = index < 0 ? code.length : Math.min(index, code.length)
          field.setSelectionRange(at, Math.min(at + 1, code.length))
          move(at)
        }}
        onPaste={(e) => {
          const next = clean(e.clipboardData.getData('text'))
          if (next.length === digits) {
            e.preventDefault()
            update(next)
            move(digits)
            requestAnimationFrame(() => inner.current?.setSelectionRange(digits, digits))
          }
        }}
        onChange={(e) => {
          const field = e.currentTarget
          const next = clean(field.value)
          const pos = clean(field.value.slice(0, field.selectionStart ?? field.value.length)).length
          if (next !== field.value) {
            field.value = next
            field.setSelectionRange(pos, pos)
          }
          move(pos)
          update(next)
        }}
      />
      {Array.from({ length: digits }, (_, i) => (
        <span
          key={i}
          aria-hidden
          data-active={Math.min(digits - 1, code.length, caret ?? code.length) === i}
        >
          {code[i] ? (masked ? '•' : code[i]) : ''}
        </span>
      ))}
    </div>
  )
})
