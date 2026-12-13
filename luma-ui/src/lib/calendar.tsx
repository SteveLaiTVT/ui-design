import { useEffect, useRef, useState } from 'react'
import { clsx } from 'clsx'
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import type { ValueProps } from './core.js'
import { useControllable } from './core.js'
import { IconButton } from './actions.js'
import { Popover } from './overlays.js'

export function localDate(date: Date = new Date()) {
  return [
    String(date.getFullYear()).padStart(4, '0'),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}
const parse = (day: string) => new Date(day + 'T12:00:00')
function calendarDay(year: number, month: number, day: number) {
  const date = new Date(2000, 0, 1, 12)
  date.setFullYear(year, month, day)
  return date
}
function validDay(raw?: string): string | undefined {
  if (!raw || !/^\d{4}-\d{2}-\d{2}$/.test(raw) || raw.startsWith('0000-')) return
  return localDate(parse(raw)) === raw ? raw : undefined
}
const weekdays = ['日', '一', '二', '三', '四', '五', '六']
export interface CalendarProps extends ValueProps<string> {
  min?: string
  max?: string
  firstDay?: 0 | 1
  variant?: 'circle' | 'rounded' | 'soft'
  disabledDate?: (day: string) => boolean
  className?: string
  defaultMonth?: string
  onSelectDate?: (day: string) => void
}
export function Calendar({
  value,
  defaultValue,
  onValueChange,
  min,
  max,
  variant = 'circle',
  firstDay = 1,
  disabledDate,
  defaultMonth,
  onSelectDate,
  className,
}: CalendarProps) {
  const [date, setDate] = useControllable<string | undefined>(
    value,
    defaultValue,
    (next) => next && onValueChange?.(next),
  )
  const today = localDate()
  const from = validDay(min) ?? '0001-01-01'
  const to = validDay(max) ?? '9999-12-31'
  const withinBounds = (day: string) => (from > to || day < from ? from : day > to ? to : day)
  const initial = defaultMonth?.length === 7 ? defaultMonth + '-01' : defaultMonth
  const reference = withinBounds(validDay(date) ?? validDay(initial) ?? today)
  const [focus, setFocus] = useState(reference)
  const ref = useRef<HTMLDivElement>(null)
  const move = useRef(false)
  const shown = parse(withinBounds(focus))
  const year = shown.getFullYear(),
    month = shown.getMonth()
  const days = calendarDay(year, month + 1, 0).getDate()
  const isoMonth = (m: number, d = 1) => {
    const next = calendarDay(year, m, d)
    return next.getFullYear() > 9999 ? '9999-12-31' : localDate(next)
  }
  const dayKey = (d: number) => isoMonth(month, d)
  const start = (parse(dayKey(1)).getDay() + 7 - firstDay) % 7
  useEffect(() => {
    setFocus(reference)
  }, [reference])
  useEffect(() => {
    setFocus((previous) => (from > to || previous < from ? from : previous > to ? to : previous))
  }, [from, to])
  useEffect(() => {
    if (move.current) {
      ref.current?.querySelector<HTMLElement>('button[tabindex="0"]')?.focus({ preventScroll: true })
      move.current = false
    }
  }, [focus])
  const goTo = (day: string, byKeyboard = false) => {
    const next = withinBounds(day)
    move.current = byKeyboard && next !== focus
    setFocus(next)
  }
  const changeMonth = (increment: number, byKeyboard = false) => {
    const last = calendarDay(year, month + increment + 1, 0).getDate()
    goTo(isoMonth(month + increment, Math.min(shown.getDate(), last)), byKeyboard)
  }
  return (
    <div className={clsx('lu-calendar', className)} data-variant={variant}>
      <div className="lu-month">
        <IconButton
          size="sm"
          variant="ghost"
          aria-label="上个月"
          disabled={dayKey(0) < from}
          onClick={() => changeMonth(-1)}
        >
          <ChevronLeft />
        </IconButton>
        <strong aria-live="polite">
          {year} 年 {month + 1} 月
        </strong>
        <IconButton
          size="sm"
          variant="ghost"
          aria-label="下个月"
          disabled={dayKey(days) >= to}
          onClick={() => changeMonth(1)}
        >
          <ChevronRight />
        </IconButton>
      </div>
      <div className="lu-week" aria-hidden>
        {weekdays.map((_, i) => (
          <span key={i}>{weekdays[(i + firstDay) % 7]}</span>
        ))}
      </div>
      <div
        className="lu-date-grid"
        ref={ref}
        role="group"
        aria-label="日期"
        onKeyDown={(e) => {
          const jumps: Record<string, number> = {
            ArrowUp: -7,
            ArrowDown: 7,
            ArrowLeft: -1,
            ArrowRight: 1,
            Home: -(shown.getDay() + 7 - firstDay) % 7,
            End: 6 - ((shown.getDay() + 7 - firstDay) % 7),
          }
          if (e.key in jumps || e.key === 'PageDown' || e.key === 'PageUp') {
            e.preventDefault()
            if (e.key in jumps) goTo(dayKey(shown.getDate() + jumps[e.key]), true)
            else changeMonth(e.key === 'PageUp' ? -1 : 1, true)
          }
        }}
      >
        {Array.from({ length: start }, (_, i) => (
          <i key={'blank' + i} />
        ))}
        {Array.from({ length: days }, (_, i) => {
          const day = dayKey(i + 1)
          const disabled = day < from || day > to || !!disabledDate?.(day)
          return (
            <button
              key={day}
              type="button"
              tabIndex={focus === day ? 0 : -1}
              data-date={day}
              aria-label={year + ' 年 ' + (month + 1) + ' 月 ' + (i + 1) + ' 日'}
              aria-pressed={date === day}
              aria-current={today === day ? 'date' : undefined}
              aria-disabled={disabled || undefined}
              onFocus={() => setFocus(withinBounds(day))}
              onClick={() => {
                if (!disabled) {
                  setDate(day)
                  setFocus(day)
                  onSelectDate?.(day)
                }
              }}
            >
              {i + 1}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export interface DatePickerProps extends Omit<CalendarProps, 'variant'> {
  variant?: 'filled' | 'outline' | 'soft'
  placeholder?: string
  disabled?: boolean
  name?: string
  'aria-label'?: string
}
export function DatePicker({
  value,
  defaultValue,
  onValueChange,
  variant = 'outline',
  placeholder = '选择日期',
  className,
  disabled,
  name,
  'aria-label': aria = '日期',
  ...options
}: DatePickerProps) {
  const [date, setDate] = useControllable<string | undefined>(
    value,
    defaultValue,
    (next) => next && onValueChange?.(next),
  )
  const [open, show] = useState(false)
  const current = validDay(date)
  const display = current?.replaceAll('-', ' / ') || placeholder
  return (
    <>
      {name && <input type="hidden" name={name} disabled={disabled} value={current ?? ''} />}
      <Popover
        aria-label="日期选择"
        open={open}
        onOpenChange={show}
        align="start"
        trigger={
          <button
            type="button"
            aria-label={aria + ' ' + display}
            disabled={disabled}
            className={clsx('lu-date-picker', className)}
            data-variant={variant}
          >
            <CalendarDays />
            <span>{display}</span>
            <ChevronDown />
          </button>
        }
      >
        <Calendar
          {...options}
          value={current}
          onValueChange={setDate}
          onSelectDate={(day) => {
            show(false)
            options.onSelectDate?.(day)
          }}
        />
      </Popover>
    </>
  )
}
