import {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import type {
  CSSProperties,
  Dispatch,
  HTMLAttributes,
  MutableRefObject,
  ReactNode,
  Ref,
  SetStateAction,
} from 'react'
import { clsx } from 'clsx'
import { LensFilter } from './lens.js'
import { createTheme } from './color.js'
import type { ThemeMode, ThemeOptions, Material } from './color.js'

export type Size = 'sm' | 'md' | 'lg'
export type Intent = 'primary' | 'neutral' | 'success' | 'danger' | 'warning' | 'info'
export type Shape = 'pill' | 'rounded'
export type Option<T extends string = string> = {
  value: T
  label: ReactNode
  icon?: ReactNode
  disabled?: boolean
}
export type ValueProps<T> = { value?: T; defaultValue?: T; onValueChange?: (value: T) => void }
export type CheckedProps = {
  checked?: boolean
  defaultChecked?: boolean
  onCheckedChange?: (checked: boolean) => void
}

export function useControllable<T>(
  value: T | undefined,
  initial: T,
  onChange?: (next: T) => void,
): [T, Dispatch<SetStateAction<T>>] {
  const [state, set] = useState(initial)
  const current = value === undefined ? state : value
  const update = useCallback(
    (next: SetStateAction<T>) => {
      const result = typeof next === 'function' ? (next as (prev: T) => T)(current) : next
      if (value === undefined) set(result)
      if (!Object.is(result, current)) onChange?.(result)
    },
    [current, value, onChange],
  )
  return [current, update]
}
export function combineRef<T>(ref: Ref<T> | undefined, inner: MutableRefObject<T | null>) {
  return (node: T | null) => {
    inner.current = node
    if (typeof ref === 'function') ref(node)
    else if (ref) (ref as MutableRefObject<T | null>).current = node
  }
}

const ThemeContext = createContext(createTheme())
export const useLuma = () => useContext(ThemeContext)
function subscribeMode(listener: () => void) {
  const media = window.matchMedia?.('(prefers-color-scheme: dark)')
  media?.addEventListener('change', listener)
  return () => media?.removeEventListener('change', listener)
}
const darkPreference = () => !!window.matchMedia?.('(prefers-color-scheme: dark)').matches
export function useColorMode(mode: ThemeMode = 'system') {
  const prefersDark = useSyncExternalStore(subscribeMode, darkPreference, () => false)
  return mode === 'system' ? (prefersDark ? 'dark' : 'light') : mode
}

export function useThemeAttributes() {
  const theme = useLuma()
  return {
    className: 'lu-theme',
    style: theme.variables as CSSProperties,
    'data-color-mode': theme.mode,
    'data-motion': theme.motion,
    'data-contrast': theme.contrast,
    'data-transparency': theme.transparency,
  }
}

export interface LumaProviderProps
  extends Omit<ThemeOptions, 'mode'>, Omit<HTMLAttributes<HTMLDivElement>, 'color'> {
  mode?: ThemeMode
}
export function LumaProvider({
  seed,
  mode = 'light',
  contrast,
  transparency,
  radius,
  motion,
  ...rest
}: LumaProviderProps) {
  const resolved = useColorMode(mode)
  const theme = useMemo(
    () => createTheme({ seed, mode: resolved, radius, motion, contrast, transparency }),
    [seed, resolved, radius, motion, contrast, transparency],
  )
  return (
    <ThemeContext.Provider value={theme}>
      <ThemeContainer {...rest} />
    </ThemeContext.Provider>
  )
}
export const ThemeContainer = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  function ThemeContainer({ className, style, ...props }, ref) {
    const attrs = useThemeAttributes()
    return (
      <div
        ref={ref}
        {...attrs}
        {...props}
        className={clsx(attrs.className, className)}
        style={{ ...attrs.style, ...style }}
      />
    )
  },
)

export interface SurfaceProps extends HTMLAttributes<HTMLDivElement> {
  material?: Material
  radius?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'pill' | 'none'
  tone?: 'auto' | 'light' | 'dark'
  interactiveLight?: boolean
  refraction?: number
}
export const Surface = forwardRef<HTMLDivElement, SurfaceProps>(function Surface(
  {
    material = 'solid',
    radius = 'lg',
    tone = 'auto',
    interactiveLight = true,
    refraction = 0,
    children,
    className,
    onPointerMove,
    onPointerLeave,
    ...props
  },
  ref,
) {
  const raf = useRef(0)
  useEffect(() => () => cancelAnimationFrame(raf.current), [])
  const { motion, transparency, radius: scale } = useLuma()
  const liquid = material === 'liquid' && transparency !== 'reduced'
  const glossy = interactiveLight && liquid && motion !== 'reduced'
  return (
    <div
      ref={ref}
      data-material={material}
      data-tone={tone}
      data-radius={radius}
      className={clsx('lu-surface', className)}
      onPointerMove={(e) => {
        onPointerMove?.(e)
        if (
          !glossy ||
          window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
          e.pointerType === 'touch' ||
          e.defaultPrevented
        )
          return
        const el = e.currentTarget,
          x = e.clientX,
          y = e.clientY
        cancelAnimationFrame(raf.current)
        raf.current = requestAnimationFrame(() => {
          const box = el.getBoundingClientRect()
          el.style.setProperty('--lu-light-x', x - box.left + 'px')
          el.style.setProperty('--lu-light-y', y - box.top + 'px')
        })
      }}
      onPointerLeave={(e) => {
        onPointerLeave?.(e)
        if (glossy) {
          cancelAnimationFrame(raf.current)
          e.currentTarget.style.removeProperty('--lu-light-x')
          e.currentTarget.style.removeProperty('--lu-light-y')
        }
      }}
      {...props}
    >
      {children}
      {liquid && refraction > 0 && <LensFilter key={radius + scale} amount={refraction} />}
    </div>
  )
})
export type { Material } from './color.js'
