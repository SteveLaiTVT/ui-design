import { useEffect, useLayoutEffect, useRef, useState } from 'react'

type TranscriptEvent = { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }
type SpeechEngine = {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
  onstart: (() => void) | null
  onspeechstart: (() => void) | null
  onspeechend: (() => void) | null
  onresult: ((event: TranscriptEvent) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void
  abort(): void
  stop(): void
}
type SpeechCtor = new () => SpeechEngine
type SpeechWindow = Window & { SpeechRecognition?: SpeechCtor; webkitSpeechRecognition?: SpeechCtor }
type Phase = 'off' | 'starting' | 'listening' | 'paused' | 'ending'
const problems: Record<string, string> = {
  'not-allowed': '没有麦克风权限。可在浏览器设置里开启，或直接打字。',
  'service-not-allowed': '浏览器没有启用语音识别，可以用键盘听写或打字。',
  'audio-capture': '麦克风暂不可用，请检查是否被其他应用占用。',
  network: '语音服务连接失败，可以重试或改用键盘听写。',
  'no-speech': '刚才没听清，再说一次或直接打字。',
  'language-not-supported': '当前设备不支持中文语音识别，可以使用键盘听写。',
  unsupported: '这里无法使用语音识别，可以用系统键盘听写或直接打字。',
  insecure: '语音识别需要 HTTPS 或本机页面，可以先打字。',
}
const recognition = () => {
  const w = window as SpeechWindow
  return w.SpeechRecognition || w.webkitSpeechRecognition
}
export function clock(seconds: number) {
  return [Math.floor(seconds / 60), seconds % 60].map((v) => String(v).padStart(2, '0')).join(':')
}
export function joinSpeech(before: string, after: string) {
  const left = before.trimEnd(),
    right = after.trimStart()
  if (!left || !right) return left + right
  return (
    left +
    (/[。！？；，、,.:;!?\n]$/.test(left)
      ? ''
      : /[a-z0-9]$/i.test(left) && /^[a-z0-9]/i.test(right)
        ? ' '
        : '，') +
    right
  )
}

const finishPhrase = /(?:^|[，。！？、,.!?\s]+)就[这這]些[。！？.!?\s]*$/u
export function useDictation(
  update: (value: string) => void,
  failed: (msg: string) => void,
  finish: (words: string) => void,
) {
  const endByVoice = useRef(finish)
  useLayoutEffect(() => {
    endByVoice.current = finish
  }, [finish])
  const [phase, setPhase] = useState<Phase>('off')
  const [speaking, setSpeaking] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const engine = useRef<SpeechEngine | null>(null)
  const elapsedMs = useRef(0)
  const since = useRef(0)
  const tick = useRef<number>(0)
  const expiry = useRef<number>(0)
  const deadline = useRef<number>(0)
  const text = useRef('')
  const userPaused = useRef(false)
  const after = useRef<((value: string) => void) | null>(null)
  const dispose = (abort: boolean) => {
    window.clearInterval(tick.current)
    window.clearTimeout(expiry.current)
    window.clearTimeout(deadline.current)
    if (since.current) {
      elapsedMs.current += Date.now() - since.current
      since.current = 0
    }
    const e = engine.current
    engine.current = null
    if (e) {
      e.onstart = e.onspeechstart = e.onspeechend = e.onresult = e.onerror = e.onend = null
      if (abort) {
        try {
          e.abort()
        } catch {}
      }
    }
  }
  const reset = () => {
    after.current = null
    dispose(true)
    elapsedMs.current = 0
    setElapsed(0)
    setSpeaking(false)
    setPhase('off')
  }
  const problem = (key: string) => {
    after.current = null
    dispose(true)
    setSpeaking(false)
    setPhase('off')
    failed(problems[key] || '语音识别中断，已保留听到的文字。')
  }
  const end = (abort = false) => {
    const next = after.current
    after.current = null
    dispose(abort)
    setSpeaking(false)
    setPhase('paused')
    if (next) next(text.current)
    else if (!userPaused.current && !text.current.trim()) problem('no-speech')
  }
  const stop = (next?: (value: string) => void) => {
    const e = engine.current
    if (!e) {
      if (next) next(text.current)
      return
    }
    if (after.current) return
    userPaused.current = !next
    after.current = next || null
    setPhase('ending')
    window.clearTimeout(deadline.current)
    expiry.current = window.setTimeout(() => end(true), 1550)
    try {
      e.stop()
    } catch {
      end(true)
    }
  }
  const begin = (base: string) => {
    const Engine = recognition()
    if (engine.current) return
    if (!window.isSecureContext) {
      problem('insecure')
      return
    }
    if (!Engine) {
      problem('unsupported')
      return
    }
    userPaused.current = false
    const source = base.trim()
    text.current = source
    setPhase('starting')
    setSpeaking(false)
    after.current = null
    try {
      const e = new Engine()
      engine.current = e
      e.continuous = true
      e.interimResults = true
      e.lang = /^zh(?:-|$)/i.test(navigator.language) ? navigator.language : 'zh-CN'
      e.maxAlternatives = 1
      e.onstart = () => {
        window.clearTimeout(deadline.current)
        setPhase('listening')
        since.current = Date.now()
        tick.current = window.setInterval(() => {
          setElapsed(Math.floor((elapsedMs.current + Date.now() - since.current) / 1000))
        }, 250)
      }
      e.onspeechstart = () => setSpeaking(true)
      e.onspeechend = () => setSpeaking(false)
      e.onresult = (event) => {
        const results = Array.from(event.results)
        const last = results.at(-1)
        const phrase = last?.[0]?.transcript || ''
        const done = !!last?.isFinal && finishPhrase.test(phrase)
        const combined = results
          .map((result, index) => {
            const segment = result[0]?.transcript || ''
            return done && index === results.length - 1 ? segment.replace(finishPhrase, '') : segment
          })
          .join('')
        const line = joinSpeech(source, combined)
        if (done && !userPaused.current && !after.current && line.trim()) {
          reset()
          endByVoice.current(line.trim())
          return
        }
        if (!combined.trim() && !done) return
        text.current = line
        update(line)
        setSpeaking(!last?.isFinal)
      }
      e.onend = () => end()
      e.onerror = (event) => {
        if (
          (userPaused.current || (after.current && text.current.trim())) &&
          ['no-speech', 'aborted'].includes(event.error)
        )
          end(true)
        else problem(event.error)
      }
      deadline.current = window.setTimeout(() => problem('network'), 20000)
      e.start()
    } catch {
      problem('audio-capture')
    }
  }
  useEffect(() => {
    const hide = () => {
      if (!engine.current) return
      after.current = null
      dispose(true)
      setPhase('paused')
      setSpeaking(false)
    }
    const visibility = () => {
      if (document.hidden) hide()
    }
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('pagehide', hide)
    return () => {
      after.current = null
      dispose(true)
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('pagehide', hide)
    }
  }, [])
  return { phase, begin, stop, reset, elapsed, speaking }
}
