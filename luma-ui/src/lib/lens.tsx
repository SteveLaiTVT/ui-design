import { useEffect, useId, useRef } from 'react'

const cache = new Map<string, string>()

function displacementMap(width: number, height: number, radius: number) {
  const key = [width, height, radius].join('-')
  const saved = cache.get(key)
  if (saved) return saved
  const ratio = Math.min(1, 480 / width, 320 / height)
  const canvas = document.createElement('canvas')
  const w = (canvas.width = Math.max(2, Math.round(width * ratio))),
    h = (canvas.height = Math.max(2, Math.round(height * ratio)))
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''
  const field = ctx.createImageData(w, h)
  const data = field.data
  const r = Math.min(width / 2, height / 2, radius)
  const rim = Math.min(22, Math.max(6, r * 0.79), Math.min(width, height) * 0.33)
  for (let y = 0; y < h; y++) {
    const cy = ((y + 0.5) * height) / h - height / 2,
      dy = Math.abs(cy) - height / 2 + r
    for (let x = 0; x < w; x++) {
      const cx = ((x + 0.5) * width) / w - width / 2,
        dx = Math.abs(cx) - width / 2 + r
      const edge = Math.sqrt(Math.max(dx, 0) ** 2 + Math.max(dy, 0) ** 2)
      const dist = r - edge - Math.min(0, Math.max(dx, dy))
      let nx = 0,
        ny = 0
      if (dist > 0 && dist < rim) {
        if (edge > 0) {
          nx = Math.max(dx, 0) / edge
          ny = Math.max(dy, 0) / edge
        } else if (dx > dy) nx = 1
        else ny = 1
        const t = dist / rim
        const strength = (1 - t) ** 2 * (0.72 + 2.75 * t)
        nx *= -Math.sign(cx) * strength
        ny *= -Math.sign(cy) * strength
      }
      const i = (y * w + x) * 4
      data[i] = 128 + nx * 127
      data[i + 1] = 128 + ny * 127
      data[i + 2] = 128
      data[i + 3] = 255
    }
  }
  ctx.putImageData(field, 0, 0)
  const png = canvas.toDataURL()
  if (cache.size >= 32) cache.delete(cache.keys().next().value!)
  cache.set(key, png)
  return png
}

export function LensFilter({ amount }: { amount: number }) {
  const uid = useId().replace(/[^\w-]/g, '')
  const id = 'lu-lens-' + uid
  const ref = useRef<SVGSVGElement>(null)
  useEffect(() => {
    const svg = ref.current,
      target = svg?.parentElement,
      image = svg?.querySelector('feImage')
    const filter = svg?.querySelector('filter')
    if (
      !target ||
      !image ||
      !filter ||
      !window.ResizeObserver ||
      !window.CSS?.supports('backdrop-filter', 'url("#lens")')
    )
      return
    const motion = window.matchMedia('(prefers-reduced-transparency: reduce)')
    const update = () => {
      if (motion.matches) {
        target.style.removeProperty('--lu-lens')
        return
      }
      const w = target.offsetWidth,
        h = target.offsetHeight
      if (w < 2 || h < 2) return
      const radiusString = getComputedStyle(target).borderTopLeftRadius
      const radius = radiusString.endsWith('%')
        ? (Math.min(w, h) * parseFloat(radiusString)) / 100
        : parseFloat(radiusString) || 0
      const map = displacementMap(w, h, Math.round(Math.min(w / 2, h / 2, radius)))
      if (!map) return
      for (const node of [filter, image]) {
        node.setAttribute('width', String(w))
        node.setAttribute('height', String(h))
      }
      image.setAttribute('href', map)
      target.style.setProperty('--lu-lens', 'url("#' + id + '")')
    }
    let frame = 0
    const schedule = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(update)
    }
    const observer = new ResizeObserver(schedule)
    observer.observe(target)
    motion.addEventListener?.('change', schedule)
    schedule()
    return () => {
      cancelAnimationFrame(frame)
      motion.removeEventListener?.('change', schedule)
      observer.disconnect()
      target.style.removeProperty('--lu-lens')
    }
  }, [id, amount])
  return (
    <svg
      ref={ref}
      aria-hidden="true"
      width="0"
      height="0"
      className="lu-lens-def"
      focusable="false"
      style={{ position: 'absolute', pointerEvents: 'none', height: 0, width: 0, overflow: 'hidden' }}
    >
      <defs>
        <filter id={id} x="0" y="0" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
          <feImage width="100%" height="100%" x="0" y="0" preserveAspectRatio="none" result="normalMap" />
          <feDisplacementMap
            in="SourceGraphic"
            in2="normalMap"
            scale={Math.max(0, Math.min(amount, 32)) * 2}
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
  )
}
