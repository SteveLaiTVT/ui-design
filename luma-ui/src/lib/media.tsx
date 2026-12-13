import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { clsx } from 'clsx'
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  Music2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
} from 'lucide-react'
import { Surface, useControllable } from './core.js'
import type { ValueProps, Material } from './core.js'
import { Slider } from './controls.js'
import { inertWhen } from './compat.js'
import { IconButton } from './actions.js'

export type AudioTrack = { src: string; title: string; artist: string; cover?: string; duration?: number }
export interface MusicPlayerProps extends ValueProps<number> {
  tracks: ReadonlyArray<AudioTrack>
  variant?: 'solid' | 'liquid' | 'compact' | 'immersive'
  className?: string
  initialTime?: number
  favorites?: ReadonlyArray<string>
  defaultFavorites?: ReadonlyArray<string>
  onFavoritesChange?: (favorites: ReadonlyArray<string>) => void
  onPlayingChange?: (playing: boolean) => void
  onError?: (error: unknown) => void
}
function clock(seconds: number) {
  const n = Number.isFinite(seconds) ? Math.max(Math.floor(seconds), 0) : 0
  return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0')
}
let activeAudio: HTMLAudioElement | null = null
export function MusicPlayer({
  tracks,
  variant = 'liquid',
  className,
  value,
  defaultValue = 0,
  onValueChange,
  initialTime = 0,
  favorites,
  defaultFavorites = [],
  onFavoritesChange,
  onPlayingChange,
  onError,
}: MusicPlayerProps) {
  const [requested, setTrack] = useControllable(value, defaultValue, onValueChange)
  const index = Math.max(0, Math.min(tracks.length - 1, requested))
  const track = tracks[index]
  const [liked, setLiked] = useControllable(favorites, defaultFavorites, onFavoritesChange)
  const [playing, setPlaying] = useState(false)
  const [duration, setDuration] = useState(track?.duration ?? 0)
  const [current, setCurrent] = useState(Math.max(0, initialTime))
  const [error, setError] = useState(false)
  const [shuffle, setShuffle] = useState(false)
  const [loop, setLoop] = useState(false)
  const audio = useRef<HTMLAudioElement>(null)
  const shouldResume = useRef(false)
  const firstSeek = useRef({ source: track?.src, time: Math.max(0, initialTime) })
  const latest = useRef({ onError, onPlayingChange })
  latest.current = { onError, onPlayingChange }
  const play = () => {
    const el = audio.current
    if (!el) return
    if (activeAudio && activeAudio !== el) activeAudio.pause()
    activeAudio = el
    setError(false)
    void el.play().catch((reason: unknown) => {
      if (reason instanceof DOMException && reason.name === 'AbortError') return
      if (el !== audio.current) return
      setPlaying(false)
      setError(true)
      latest.current.onError?.(reason)
    })
  }
  useEffect(() => {
    const el = audio.current
    if (!el || !track) return
    if (firstSeek.current.source !== track.src) firstSeek.current = { source: track.src, time: 0 }
    const time = firstSeek.current.time
    el.src = track.src
    el.currentTime = time
    setCurrent(time)
    setDuration(track.duration ?? 0)
    setError(false)
    if (shouldResume.current) {
      shouldResume.current = false
      play()
    }
    return () => {
      shouldResume.current = shouldResume.current || !el.paused
      el.pause()
      if (activeAudio === el) activeAudio = null
    }
  }, [track?.src])
  if (!track) return null
  const seek = (n: number) => {
    if (audio.current) audio.current.currentTime = n
    setCurrent(n)
  }
  const skip = (delta: number, ended = false) => {
    const move =
      shuffle && tracks.length > 1 ? 1 + Math.floor(Math.random() * (tracks.length - 1)) : delta
    const next = (index + move + tracks.length) % tracks.length
    if (next === index) {
      seek(0)
      if (ended) play()
      return
    }
    if (ended) shouldResume.current = true
    setTrack(next)
  }
  const isLiked = liked.includes(track.src)
  const compact = variant === 'compact'
  const controls = (
    <div className="lu-player-controls">
      {!compact && (
        <button
          type="button"
          aria-label="随机播放"
          aria-pressed={shuffle}
          onClick={() => setShuffle(!shuffle)}
        >
          <Shuffle />
        </button>
      )}
      <button type="button" aria-label="上一首" onClick={() => skip(-1)}>
        <SkipBack fill="currentColor" />
      </button>
      <button
        type="button"
        className="lu-player-play"
        aria-label={playing ? '暂停' : '播放'}
        onClick={() => {
          if (audio.current?.paused) play()
          else audio.current?.pause()
        }}
      >
        {playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
      </button>
      <button type="button" aria-label="下一首" onClick={() => skip(1)}>
        <SkipForward fill="currentColor" />
      </button>
      {!compact && (
        <button type="button" aria-label="单曲循环" aria-pressed={loop} onClick={() => setLoop(!loop)}>
          {loop ? <Repeat1 /> : <Repeat />}
        </button>
      )}
    </div>
  )
  return (
    <Surface
      refraction={10}
      material={variant === 'liquid' ? 'liquid' : 'solid'}
      tone={variant === 'liquid' ? 'dark' : 'auto'}
      radius="lg"
      className={clsx('lu-player', className)}
      role="group"
      aria-label="音乐播放器"
      data-variant={variant}
    >
      <audio
        ref={audio}
        preload={initialTime > 0 || !track.duration ? 'metadata' : 'none'}
        loop={loop}
        onPlay={() => {
          setPlaying(true)
          latest.current.onPlayingChange?.(true)
        }}
        onPause={() => {
          setPlaying(false)
          latest.current.onPlayingChange?.(false)
        }}
        onEnded={() => skip(1, true)}
        onLoadedMetadata={(e) => {
          if (Number.isFinite(e.currentTarget.duration)) setDuration(e.currentTarget.duration)
        }}
        onTimeUpdate={(e) => setCurrent(e.currentTarget.currentTime)}
        onError={(e) => {
          setPlaying(false)
          setError(true)
          latest.current.onError?.(e.currentTarget.error)
        }}
      />
      <div className="lu-player-track">
        {track.cover ? (
          <img className="lu-player-cover" src={track.cover} alt="" />
        ) : (
          <span className="lu-player-cover">
            <Music2 />
          </span>
        )}
        <div className="lu-player-copy" aria-live="polite">
          <strong>{track.title}</strong>
          <span>{error ? '音频不可用' : track.artist}</span>
        </div>
        {compact ? (
          controls
        ) : (
          <button
            type="button"
            className="lu-player-fav"
            aria-label={isLiked ? '取消喜欢' : '喜欢歌曲'}
            aria-pressed={isLiked}
            onClick={() =>
              setLiked(isLiked ? liked.filter((id) => id !== track.src) : [...liked, track.src])
            }
          >
            <Heart fill={isLiked ? 'currentColor' : 'none'} />
          </button>
        )}
      </div>
      <div className="lu-player-seek">
        <Slider
          aria-label="播放进度"
          value={current}
          min={0}
          max={duration || 1}
          step={0.1}
          variant="thin"
          size="sm"
          disabled={!duration}
          formatValue={clock}
          onValueChange={seek}
        />
        {!compact && (
          <div className="lu-player-times">
            <span>{clock(current)}</span>
            <span>{clock(duration)}</span>
          </div>
        )}
      </div>
      {!compact && controls}
    </Surface>
  )
}

export type Slide = { src: string; alt: string; content?: ReactNode }
export interface CarouselProps extends ValueProps<number> {
  slides: ReadonlyArray<Slide>
  className?: string
  ratio?: CSSProperties['aspectRatio']
  controls?: 'both' | 'dots' | 'arrows'
  fit?: 'cover' | 'contain'
  'aria-label'?: string
}
export function Carousel({
  slides,
  ratio = '16 / 10',
  controls = 'both',
  fit = 'cover',
  className,
  'aria-label': label = '图片轮播',
  value,
  defaultValue = 0,
  onValueChange,
}: CarouselProps) {
  const [raw, set] = useControllable(value, defaultValue, onValueChange)
  const start = useRef<{ x: number; y: number; id: number } | null>(null)
  if (!slides.length) return null
  const current = Math.min(slides.length - 1, Math.max(0, raw))
  const step = (delta: number) => set((current + delta + slides.length) % slides.length)
  return (
    <div
      role="region"
      aria-roledescription="轮播"
      aria-label={label}
      className={clsx('lu-carousel', className)}
      tabIndex={0}
      style={{ aspectRatio: ratio }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault()
          step(e.key === 'ArrowLeft' ? -1 : 1)
        }
      }}
      onPointerDown={(e) => {
        if (!e.isPrimary || e.button !== 0 || (e.target as Element).closest('button,a,input,textarea'))
          return
        start.current = { x: e.clientX, y: e.clientY, id: e.pointerId }
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerUp={(e) => {
        const point = start.current
        start.current = null
        if (!point || point.id !== e.pointerId) return
        const delta = e.clientX - point.x
        if (Math.abs(delta) > 36 && Math.abs(delta) > Math.abs(e.clientY - point.y))
          step(delta < 0 ? 1 : -1)
      }}
      onPointerCancel={() => {
        start.current = null
      }}
    >
      <div aria-live="polite" className="lu-slides">
        {slides.map((slide, index) => (
          <div
            className="lu-slide"
            key={index}
            data-active={index === current}
            aria-hidden={index !== current}
            {...inertWhen(index !== current)}
          >
            <img src={slide.src} alt={slide.alt} draggable={false} style={{ objectFit: fit }} />
            {slide.content}
          </div>
        ))}
      </div>
      {slides.length > 1 && controls !== 'dots' && (
        <>
          <IconButton
            className="lu-prev"
            variant="liquid"
            aria-label="上一张"
            size="sm"
            onClick={() => step(-1)}
          >
            <ChevronLeft />
          </IconButton>
          <IconButton
            className="lu-next"
            variant="liquid"
            aria-label="下一张"
            size="sm"
            onClick={() => step(1)}
          >
            <ChevronRight />
          </IconButton>
        </>
      )}
      {slides.length > 1 && controls !== 'arrows' && (
        <div className="lu-dots">
          {slides.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={'第 ' + (i + 1) + ' 张'}
              aria-current={i === current}
              onClick={() => set(i)}
            >
              <span />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export interface ImageCardProps {
  src: string
  alt?: string
  title: ReactNode
  description?: ReactNode
  action?: ReactNode
  eyebrow?: ReactNode
  variant?: 'overlay' | 'glass' | 'stacked'
  material?: Material
  ratio?: CSSProperties['aspectRatio']
  className?: string
}
export function ImageCard({
  src,
  alt = '',
  title,
  description,
  action,
  eyebrow,
  variant = 'overlay',
  material = 'solid',
  ratio = '4 / 3',
  className,
}: ImageCardProps) {
  return (
    <Surface material={material} className={clsx('lu-image-card', className)} data-variant={variant}>
      <img draggable={false} src={src} alt={alt} style={{ aspectRatio: ratio }} />
      <Surface
        radius="md"
        className="lu-image-caption"
        material={variant === 'glass' ? 'liquid' : 'solid'}
        tone={variant === 'glass' ? 'dark' : 'auto'}
      >
        <div>
          {eyebrow && <small>{eyebrow}</small>}
          <strong>{title}</strong>
          {description && <span>{description}</span>}
        </div>
        {action}
      </Surface>
    </Surface>
  )
}
