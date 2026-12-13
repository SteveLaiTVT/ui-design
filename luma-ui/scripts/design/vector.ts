import type { FrameSpec, PaintSpec, ShadowSpec } from './model'

const decimal = (n: number) => Math.round(n * 100) / 100
const px = (v: string) => parseFloat(v) || 0
function hex(value: number) {
  return Math.max(0, Math.min(255, Math.round(value)))
    .toString(16)
    .padStart(2, '0')
}
function parseColor(css: string, bindings?: Map<string, string>): PaintSpec | undefined {
  if (!css || css === 'transparent' || css === 'none') return
  const raw = css
    .replace('color(srgb ', '')
    .match(/[-+]?(?:\d*\.)?\d+(?:e[-+]?\d+)?/g)
    ?.map(Number)
  if (!raw?.length) return
  const mult = css.startsWith('color(') ? 255 : 1
  const alpha = raw[3] ?? 1
  if (alpha < 0.01) return
  const rgb =
    '#' +
    raw
      .slice(0, 3)
      .map((n) => hex(mult * n))
      .join('')
  const token = bindings?.get(rgb)
  return { hex: rgb, alpha: decimal(alpha), ...(token ? { token } : {}) }
}
function shadowData(style: CSSStyleDeclaration, bindings: Map<string, string>) {
  const parts = style.boxShadow.split(/,\s*(?![^()]*\))/)
  const all: ShadowSpec[] = []
  for (const part of parts) {
    const color = part.match(/(?:rgba?|color)\([^)]+\)/)?.[0]
    const paint = color ? parseColor(color, bindings) : undefined
    if (!color || !paint) continue
    const [x, y, blur, spread] =
      part
        .replace(color, '')
        .match(/-?[\d.]+px/g)
        ?.map(px) ?? []
    if (x === undefined) continue
    all.push({ x, y, blur: blur ?? 0, spread: spread ?? 0, color: paint, inset: part.includes('inset') })
  }
  return all
}

function label(node: Element) {
  return (
    node.getAttribute('data-label') ||
    node.getAttribute('aria-label') ||
    node.getAttribute('alt') ||
    node
      .getAttribute('class')
      ?.split(' ')
      .filter((v) => v !== 'lu-press' && v !== 'lucide')[0]
      ?.replace(/^(lu-|lucide-)/, '') ||
    node.tagName.toLowerCase()
  )
}
function bitmapName(url: string) {
  const match = url
    .split('/')
    .pop()
    ?.split(/[.?"]+/)[0]
  if (!match || !/^[a-z]+[0-9]*$/.test(match)) return undefined
  return match
}
function svgString(svg: SVGSVGElement) {
  const clone = svg.cloneNode(true) as SVGSVGElement
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  const originals = [svg, ...svg.querySelectorAll('*')]
  const copies = [clone, ...clone.querySelectorAll('*')]
  for (const [i, node] of copies.entries()) {
    const style = getComputedStyle(originals[i])
    for (const key of ['class', 'style', 'id', 'aria-hidden', 'focusable']) node.removeAttribute(key)
    node.setAttribute('stroke', parseColor(style.stroke)?.hex ?? 'none')
    node.setAttribute('fill', parseColor(style.fill)?.hex ?? 'none')
    node.setAttribute('stroke-width', String(px(style.strokeWidth)))
    node.setAttribute('stroke-linecap', style.strokeLinecap)
    node.setAttribute('stroke-linejoin', style.strokeLinejoin)
    if (node.hasAttribute('pathLength')) {
      const length = Number(node.getAttribute('r')) * 2 * Math.PI
      const num = Number(node.getAttribute('pathLength'))
      const arr = node.getAttribute('stroke-dasharray')
      if (arr && length && num)
        node.setAttribute(
          'stroke-dasharray',
          arr
            .split(' ')
            .map((n) => decimal((Number(n) / num) * length))
            .join(' '),
        )
      node.removeAttribute('pathLength')
    }
  }
  return new XMLSerializer().serializeToString(clone)
}

function textFrame(
  value: string,
  x: number,
  midline: number,
  width: number,
  style: CSSStyleDeclaration,
  bind: Map<string, string>,
  textColor = style.color,
): FrameSpec {
  const size = px(style.fontSize),
    weight = Number(style.fontWeight) || 400,
    tracking = px(style.letterSpacing)
  return {
    name: value,
    x: decimal(x),
    y: decimal(midline - size * 0.62),
    w: decimal(Math.max(width, 2)),
    h: decimal(size * 1.24),
    fill: parseColor(textColor, bind),
    text: { content: value, size, weight, tracking },
  }
}
function textNodes(
  node: ChildNode,
  parent: DOMRect,
  style: CSSStyleDeclaration,
  bind: Map<string, string>,
) {
  const value = node.textContent ?? ''
  if (!value.trim()) return []
  const range = document.createRange()
  range.selectNodeContents(node)
  const rects = [...range.getClientRects()].filter((r) => r.width > 0)
  if (!rects.length) return []
  if (rects.length === 1) {
    const rect = rects[0]
    return [
      textFrame(value, rect.x - parent.x, rect.y + rect.height / 2 - parent.y, rect.width, style, bind),
    ]
  }
  const rows: { line: string; x: number; y: number; w: number }[] = []
  for (let i = 0; i < value.length; i++) {
    range.setStart(node, i)
    range.setEnd(node, i + 1)
    const rect = range.getBoundingClientRect()
    if (rect.width === 0) continue
    let row = rows.find((r) => Math.abs(r.y - (rect.y + rect.height / 2)) < 2)
    if (!row) {
      row = { line: '', x: rect.x, y: rect.y + rect.height / 2, w: 0 }
      rows.push(row)
    }
    row.line += value[i]
    row.w = rect.right - row.x
  }
  return rows.map((r) => textFrame(r.line, r.x - parent.x, r.y - parent.y, r.w, style, bind))
}

function describe(el: Element, parent: DOMRect, bind: Map<string, string>): FrameSpec | undefined {
  const style = getComputedStyle(el)
  if (
    ['none'].includes(style.display) ||
    style.visibility !== 'visible' ||
    style.opacity === '0' ||
    el.matches(
      'audio, .lu-sr-only, input[type=checkbox], input[type=radio], input[type=range], .lu-lens-def',
    )
  )
    return
  const rect = el.getBoundingClientRect()
  if (rect.width < 0.5 || rect.height < 0.5) return
  const frame: FrameSpec = {
    name: label(el),
    x: decimal(rect.x - parent.x),
    y: decimal(rect.y - parent.y),
    w: decimal(rect.width),
    h: decimal(rect.height),
  }
  if (Number(style.opacity) !== 1) frame.opacity = Number(style.opacity)
  if (el instanceof SVGSVGElement) {
    frame.icon = svgString(el)
    return frame
  }
  const isGlass = style.backdropFilter !== 'none' && style.backdropFilter?.includes('blur(')
  if (isGlass) frame.blur = Number(style.backdropFilter.match(/blur\(([\d.]+)/)?.[1] || 0)
  const fill = parseColor(style.backgroundColor, bind)
  if (fill) frame.fill = fill
  if (style.backgroundImage.includes('url(') && !el.matches('.lu-surface'))
    frame.image = bitmapName(style.backgroundImage)
  if (el instanceof HTMLImageElement) frame.image = bitmapName(el.src)
  if (el.matches('.lu-image-caption') && el.closest('[data-variant=overlay]')) {
    frame.gradient = { from: { hex: '#041020', alpha: 0 }, to: { hex: '#041020', alpha: 0.76 } }
  } else if (isGlass) {
    frame.gradient = { from: { hex: '#ffffff', alpha: 0.16 }, to: { hex: '#ffffff', alpha: 0.018 } }
  }
  const edges = [
    'borderTopLeftRadius',
    'borderTopRightRadius',
    'borderBottomRightRadius',
    'borderBottomLeftRadius',
  ] as const
  const half = Math.min(rect.width, rect.height) / 2
  const radii = edges.map((edge) =>
    decimal(Math.min(half, style[edge].endsWith('%') ? (px(style[edge]) * half) / 50 : px(style[edge]))),
  )
  if (radii.some((x) => x > 0)) frame.radius = radii
  const border = parseColor(style.borderTopColor, bind)
  if (style.borderTopWidth !== '0px' && border)
    frame.stroke = { width: px(style.borderTopWidth), color: border }
  const shadows = shadowData(style, bind)
  const inner = shadows.find((s) => s.inset && s.blur === 0 && s.spread > 0 && s.x === 0 && s.y === 0)
  if (inner) frame.stroke = { width: inner.spread, color: inner.color }
  if (isGlass && !frame.stroke) frame.stroke = { width: 1, color: { hex: '#ffffff', alpha: 0.45 } }
  const fx = shadows.filter((s) => s !== inner)
  if (fx.length) frame.shadow = fx
  if (['hidden', 'clip'].includes(style.overflow) || frame.image) frame.clip = true
  const children: FrameSpec[] = []
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    const empty = el.value === ''
    const color = empty ? getComputedStyle(el, '::placeholder').color : style.color
    const line = px(style.lineHeight) || px(style.fontSize) * 1.5
    children.push(
      textFrame(
        el.value || el.placeholder,
        0,
        el instanceof HTMLInputElement ? rect.height / 2 : line / 2,
        rect.width,
        style,
        bind,
        color,
      ),
    )
  } else {
    for (const node of el.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) {
        children.push(...textNodes(node, rect, style, bind))
      } else if (node instanceof Element) {
        const child = describe(node, rect, bind)
        if (child) children.push(child)
      }
    }
  }
  if (el.matches('input[type=radio]:checked + .lu-checkmark')) {
    const w = rect.width
    children.push({
      name: 'Dot',
      x: decimal(w * 0.28),
      y: decimal(w * 0.28),
      w: decimal(w * 0.44),
      h: decimal(w * 0.44),
      radius: Array(4).fill(decimal(w * 0.22)),
      fill: parseColor(getComputedStyle(el, '::after').backgroundColor, bind),
    })
  }
  if (el.matches('.lu-tab[data-state=active]') && el.closest('.lu-tabs[data-variant=underline]')) {
    const ink = getComputedStyle(el, '::after')
    const x = px(ink.left)
    children.push({
      name: 'Indicator',
      x,
      y: frame.h - 3,
      w: frame.w - 2 * x,
      h: 3,
      radius: [1, 1, 0, 0],
      fill: parseColor(ink.backgroundColor, bind),
    })
  }
  if (el.matches('.device')) {
    const status = children.shift()
    if (status) children.push(status)
  }
  if (el.matches('.trip-hero')) {
    children.splice(1, 0, {
      name: '顶部遮罩',
      x: 0,
      y: 0,
      w: frame.w,
      h: decimal(frame.h * 0.4),
      gradient: { from: { hex: '#0a1749', alpha: 0.51 }, to: { hex: '#0a1749', alpha: 0 } },
    })
  }
  if (el.matches('.music-next')) {
    frame.fill = { hex: '#171628', alpha: 0.66 }
    frame.gradient = { from: { hex: '#ffffff', alpha: 0.12 }, to: { hex: '#ffffff', alpha: 0.02 } }
    frame.stroke = { width: 1, color: { hex: '#ffffff', alpha: 0.22 } }
  }
  if (el.matches('.music-screen')) {
    children.unshift({
      name: '封面背景与渐变',
      x: 0,
      y: 0,
      w: frame.w,
      h: frame.h,
      blur: 13,
      fill: { hex: '#171329', alpha: 0.18 },
      gradient: { from: { hex: '#17132a', alpha: 0.16 }, to: { hex: '#100d23', alpha: 0.79 } },
    })
  }
  if (el.matches('.trip-bottom,.buy-buttons') && frame.stroke) {
    children.unshift({
      name: '分隔线',
      x: 0,
      y: 0,
      w: frame.w,
      h: frame.stroke.width,
      fill: frame.stroke.color,
    })
    delete frame.stroke
  }
  if (el.matches('.price-line s')) {
    children.push({
      name: '原价划线',
      x: 0,
      y: decimal(frame.h / 2),
      w: frame.w,
      h: 1,
      fill: parseColor(style.color, bind),
    })
  }
  if (el.matches('.trip-choice .lu-date-picker > span')) {
    for (const item of children)
      if (item.text) {
        item.name = '出发日期'
        item.text.content = '2028 / 02 / 18'
      }
  }
  if (el.matches('.trip-choice .lu-date-picker')) frame.name = '出发日期'
  if (children.length) frame.children = children
  if (
    !children.length &&
    !frame.fill &&
    !frame.stroke &&
    !frame.image &&
    !frame.gradient &&
    !frame.shadow
  )
    return
  return frame
}
export function capture(node: HTMLElement, colors: Record<string, string>) {
  const binds = new Map(Object.entries(colors).map(([key, value]) => [value, key]))
  binds.set('#ffffff', 'surface')
  const result = describe(node, node.getBoundingClientRect(), binds)
  if (!result)
    throw new Error(
      'Empty design for ' +
        node.dataset.label +
        ' ' +
        JSON.stringify(
          [...node.querySelectorAll('*')].map((n) => [
            label(n),
            getComputedStyle(n).opacity,
            n.getBoundingClientRect().width,
            n.getBoundingClientRect().height,
          ]),
        ),
    )
  return result
}
