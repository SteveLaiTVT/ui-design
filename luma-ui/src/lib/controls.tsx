import { forwardRef, useEffect, useId, useRef, useState } from 'react'
import type { CSSProperties, HTMLAttributes, InputHTMLAttributes, ReactNode } from 'react'
import { Check, Heart, Minus, Plus, Star, ThumbsUp } from 'lucide-react'
import { clsx } from 'clsx'
import type { CheckedProps, Intent, Option, Size, ValueProps } from './core.js'
import { combineRef, useControllable } from './core.js'

type NativeToggle = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'size' | 'checked' | 'defaultChecked' | 'role'
>
export interface SwitchProps extends NativeToggle, CheckedProps {
  label?: ReactNode
  size?: Size
  variant?: 'solid' | 'symbol' | 'slim'
  intent?: Intent
}
export const Switch = forwardRef<HTMLInputElement, SwitchProps>(function Switch(
  {
    label,
    size = 'md',
    intent = 'primary',
    variant = 'solid',
    className,
    checked,
    defaultChecked = false,
    onCheckedChange,
    onChange,
    disabled,
    ...props
  },
  ref,
) {
  const [on, set] = useControllable(checked, defaultChecked, onCheckedChange)
  return (
    <label
      className={clsx('lu-switch', className)}
      data-intent={intent}
      data-size={size}
      data-disabled={disabled || undefined}
      data-variant={variant}
    >
      <input
        {...props}
        ref={ref}
        type="checkbox"
        role="switch"
        checked={on}
        disabled={disabled}
        onChange={(event) => {
          onChange?.(event)
          if (!event.defaultPrevented) set(event.currentTarget.checked)
        }}
      />
      <span className="lu-switch-track" aria-hidden>
        <span>{variant === 'symbol' && (on ? <Check /> : <Minus />)}</span>
      </span>
      {label != null && <span>{label}</span>}
    </label>
  )
})

export interface CheckboxProps extends NativeToggle, CheckedProps {
  label?: ReactNode
  indeterminate?: boolean
  size?: Size
  shape?: 'rounded' | 'circle'
}
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  {
    label,
    size = 'md',
    shape = 'rounded',
    indeterminate = false,
    checked,
    defaultChecked = false,
    onCheckedChange,
    onChange,
    className,
    disabled,
    ...props
  },
  ref,
) {
  const inner = useRef<HTMLInputElement>(null)
  const [on, set] = useControllable(checked, defaultChecked, onCheckedChange)
  useEffect(() => {
    if (inner.current) inner.current.indeterminate = indeterminate
  }, [indeterminate, on])
  return (
    <label
      className={clsx('lu-choice', className)}
      data-size={size}
      data-disabled={disabled || undefined}
      data-shape={shape}
      data-mixed={indeterminate}
    >
      <input
        {...props}
        ref={combineRef(ref, inner)}
        type="checkbox"
        aria-checked={indeterminate ? 'mixed' : on}
        checked={on}
        disabled={disabled}
        onChange={(e) => {
          onChange?.(e)
          if (!e.defaultPrevented) set(indeterminate ? true : e.currentTarget.checked)
          e.currentTarget.indeterminate = indeterminate
        }}
      />
      <span className="lu-checkmark" aria-hidden>
        {indeterminate ? <Minus /> : <Check />}
      </span>
      {label != null && <span>{label}</span>}
    </label>
  )
})

export interface RadioGroupProps<T extends string = string> extends ValueProps<T> {
  options: ReadonlyArray<Option<T>>
  label?: ReactNode
  name?: string
  size?: Size
  layout?: 'row' | 'column'
  variant?: 'plain' | 'card'
  disabled?: boolean
  required?: boolean
  className?: string
  'aria-label'?: string
}
export function RadioGroup<T extends string = string>({
  label,
  options,
  name,
  size = 'md',
  layout = 'row',
  variant = 'plain',
  disabled,
  required,
  className,
  defaultValue,
  value,
  onValueChange,
  'aria-label': aria,
}: RadioGroupProps<T>) {
  const id = useId()
  const [selected, set] = useControllable<T | undefined>(
    value,
    defaultValue,
    (v) => v !== undefined && onValueChange?.(v),
  )
  return (
    <fieldset className={clsx('lu-radios', className)} aria-label={aria} disabled={disabled}>
      {label && <legend>{label}</legend>}
      <div data-layout={layout} data-variant={variant}>
        {options.map((item) => (
          <label
            key={item.value}
            className="lu-choice"
            data-size={size}
            data-checked={selected === item.value}
            data-disabled={disabled || item.disabled || undefined}
          >
            <input
              type="radio"
              value={item.value}
              name={name ?? id}
              checked={selected === item.value}
              required={required}
              disabled={item.disabled || disabled}
              onChange={() => set(item.value)}
            />
            <span className="lu-checkmark" aria-hidden></span>
            {item.icon}
            {item.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export interface SliderProps
  extends
    Omit<
      InputHTMLAttributes<HTMLInputElement>,
      'value' | 'defaultValue' | 'size' | 'type' | 'min' | 'max' | 'step'
    >,
    ValueProps<number> {
  min?: number
  max?: number
  step?: number
  size?: Size
  variant?: 'standard' | 'filled' | 'thin'
  intent?: Intent
  marks?: boolean
  label?: ReactNode
  showValue?: boolean
  formatValue?: (value: number) => string
}
const clamp = (n: number, min: number, max: number) =>
  Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : min
const safeIncrement = (step: number) => (Number.isFinite(step) && step > 0 ? step : 1)
function snap(n: number, start: number, end: number, step: number) {
  const ticks = Math.floor((end - start) / step + 1e-10)
  const i = Math.min(ticks, Math.round((clamp(n, start, end) - start) / step + 1e-10))
  return clamp(Number((start + i * step).toPrecision(14)), start, end)
}
export const Slider = forwardRef<HTMLInputElement, SliderProps>(function Slider(
  {
    min = 0,
    max = 100,
    step = 1,
    size = 'md',
    variant = 'standard',
    intent = 'primary',
    marks = false,
    label,
    showValue,
    formatValue = String,
    className,
    style,
    disabled,
    value,
    defaultValue = min,
    onValueChange,
    onChange,
    id,
    ...props
  },
  ref,
) {
  const [raw, set] = useControllable(value, defaultValue, onValueChange)
  min = Number.isFinite(min) ? min : 0
  max = Number.isFinite(max) ? Math.max(max, min) : min
  const safeStep = safeIncrement(step),
    num = snap(raw, min, max, safeStep)
  const progress = max > min ? ((num - min) / (max - min)) * 100 : 0
  const count = (max - min) / safeStep
  const autoId = useId(),
    inputId = id ?? autoId
  return (
    <div
      className={clsx('lu-slider', className)}
      data-size={size}
      data-variant={variant}
      data-intent={intent}
      data-disabled={disabled || undefined}
      style={{ '--lu-percent': progress + '%', ...style } as CSSProperties}
    >
      {(label != null || showValue) && (
        <div className="lu-slider-label">
          {label != null && <label htmlFor={inputId}>{label}</label>}
          {showValue && <output htmlFor={inputId}>{formatValue(num)}</output>}
        </div>
      )}
      <div className="lu-slider-body">
        <input
          {...props}
          ref={ref}
          id={inputId}
          type="range"
          min={min}
          max={max}
          step={safeStep}
          value={num}
          disabled={disabled}
          aria-valuetext={formatValue(num)}
          onChange={(e) => {
            onChange?.(e)
            if (!e.defaultPrevented) set(e.currentTarget.valueAsNumber)
          }}
        />
        <div className="lu-slider-track">
          <span />
          {marks &&
            count > 1 &&
            count <= 30 &&
            Array.from({ length: Math.ceil(count) - 1 }, (_, i) => (
              <i
                key={i}
                style={{ left: ((i + 1) / count) * 100 + '%' }}
                data-filled={num >= min + (i + 1) * safeStep}
              />
            ))}
        </div>
        <div className="lu-slider-thumb" />
      </div>
    </div>
  )
})

export interface StepperProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue'>, ValueProps<number> {
  min?: number
  max?: number
  step?: number
  size?: Size
  variant?: 'soft' | 'outline' | 'separate'
  disabled?: boolean
  labels?: [string, string]
}
export function Stepper({
  min = 1,
  max = 99,
  step = 1,
  size = 'md',
  variant = 'soft',
  className,
  disabled,
  labels = ['减少', '增加'],
  value,
  defaultValue = min,
  onValueChange,
  ...props
}: StepperProps) {
  const [raw, set] = useControllable(value, defaultValue, onValueChange)
  min = Number.isFinite(min) ? min : 1
  max = Number.isFinite(max) ? Math.max(max, min) : min
  const num = clamp(raw, min, max)
  const change = (delta: number) =>
    set(clamp(Number((num + delta * safeIncrement(step)).toPrecision(14)), min, max))
  return (
    <div
      role="group"
      {...props}
      className={clsx('lu-stepper', className)}
      data-variant={variant}
      data-size={size}
    >
      <button
        type="button"
        aria-label={labels[0]}
        className="lu-press"
        onClick={() => change(-1)}
        disabled={num <= min || disabled}
      >
        <Minus />
      </button>
      <output aria-live="polite">{num}</output>
      <button
        type="button"
        aria-label={labels[1]}
        className="lu-press"
        onClick={() => change(1)}
        disabled={num >= max || disabled}
      >
        <Plus />
      </button>
    </div>
  )
}

export interface RatingProps extends ValueProps<number> {
  max?: number
  'aria-label'?: string
  size?: Size
  variant?: 'star' | 'heart' | 'like'
  readOnly?: boolean
  disabled?: boolean
  className?: string
}
export function Rating({
  max = 5,
  size = 'md',
  variant = 'star',
  value,
  defaultValue = 0,
  onValueChange,
  readOnly,
  disabled,
  className,
  'aria-label': label = '评分',
}: RatingProps) {
  const [raw, set] = useControllable(value, defaultValue, onValueChange)
  const [hover, preview] = useState<number | null>(null)
  max = Number.isSafeInteger(max) && max >= 1 && max <= 100 ? max : 5
  const id = useId(),
    rating = Math.round(clamp(raw, 0, max))
  const Mark = variant === 'heart' ? Heart : variant === 'like' ? ThumbsUp : Star
  return (
    <div
      role={readOnly ? 'img' : 'radiogroup'}
      aria-label={readOnly ? label + ' ' + rating + ' / ' + max : label}
      className={clsx('lu-rating', className)}
      data-size={size}
      data-variant={variant}
      data-static={readOnly || disabled || undefined}
      data-disabled={disabled || undefined}
      onPointerLeave={() => preview(null)}
    >
      {Array.from({ length: max }, (_, index) => index + 1).map((v) => (
        <label
          key={v}
          onPointerEnter={(e) => {
            if (!readOnly && !disabled && e.pointerType === 'mouse') preview(v)
          }}
          data-active={(hover ?? rating) >= v}
        >
          {!readOnly && (
            <input
              aria-label={v + ' 分'}
              type="radio"
              name={id}
              value={v}
              disabled={disabled}
              checked={rating === v}
              onChange={() => set(v)}
            />
          )}
          <Mark aria-hidden />
        </label>
      ))}
    </div>
  )
}
