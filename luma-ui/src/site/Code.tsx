import { useEffect, useRef, useState } from 'react'
import { Check, Copy, Download } from 'lucide-react'
import { copyText, downloadFile } from './utils'
import type { ReactNode } from 'react'

function highlight(text: string) {
  const parts = text.split(
    /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\/\/.*|\b(?:import|export|from|as|default|function|return|const|let|async|await|new|if|else|true|false|null)\b|\b(?:[A-Z][A-Za-z0-9]+|\d+)\b|[a-zA-Z_]\w*(?=\s*=))/g,
  )
  return parts.map((p, i) => {
    if (i % 2 === 0) return p
    const kind = /^["']/.test(p)
      ? 'str'
      : p.startsWith('//')
        ? 'comment'
        : /^\d/.test(p)
          ? 'num'
          : /^[A-Z]/.test(p)
            ? 'name'
            : /^(import|export|from|as|default|function|return|const|let|async|await|new|if|else|true|false|null)$/.test(
                  p,
                )
              ? 'kw'
              : 'key'
    return (
      <span className={'syntax-' + kind} key={i}>
        {p}
      </span>
    )
  })
}

export function CodeBlock({
  code,
  label = 'React · TSX',
  toolbar,
  filename,
  compact = false,
}: {
  code: string
  label?: string
  toolbar?: ReactNode
  filename?: string
  compact?: boolean
}) {
  const [status, set] = useState<'idle' | 'done' | 'manual'>('idle')
  const ref = useRef<HTMLElement>(null)
  const timer = useRef<number>(undefined)
  useEffect(() => {
    set('idle')
    if (ref.current?.parentElement) ref.current.parentElement.scrollTop = 0
    return () => clearTimeout(timer.current)
  }, [code])
  const perform = async () => {
    const ok = await copyText(code)
    if (!ok && ref.current) {
      const range = document.createRange()
      range.selectNodeContents(ref.current)
      window.getSelection()?.removeAllRanges()
      window.getSelection()?.addRange(range)
    }
    set(ok ? 'done' : 'manual')
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => set('idle'), 1800)
  }
  return (
    <div className="code-block" data-compact={compact}>
      <div className="code-title">
        <span>{label}</span>
        {toolbar}
        {filename && (
          <button
            type="button"
            aria-label="下载示例代码"
            title="下载示例代码"
            onClick={() => downloadFile(filename, code)}
          >
            <Download />
          </button>
        )}
        <button type="button" className="copy-button" aria-label="复制代码" onClick={perform}>
          {status === 'done' ? <Check /> : <Copy />}
          <span aria-live="polite">
            {status === 'done' ? '已复制' : status === 'manual' ? '请手动复制' : '复制代码'}
          </span>
        </button>
      </div>
      <pre tabIndex={0} aria-label={label}>
        <code ref={ref}>{highlight(code)}</code>
      </pre>
    </div>
  )
}
