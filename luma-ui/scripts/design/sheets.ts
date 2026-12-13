import type { DesignSpec, FrameSpec, PaintSpec, LayoutSpec } from './model'

const safe = (s: string) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const number = (n: number) => Math.round(n * 100) / 100
const fmt = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
type Photo = { src: string; x: number; y: number; w: number; h: number }
type Size = { w: number; h: number }
type Corners = Size & { radius?: number[] }
const overviewChoice: Record<string, number> = {
  Button: 3,
  Avatar: 9,
  Progress: 3,
  Switch: 3,
  Input: 2,
  Rating: 1,
  TabBar: 0,
  ImageCard: 1,
  Surface: 5,
  Stepper: 1,
  Slider: 1,
  Tag: 4,
  Badge: 2,
  RadioGroup: 2,
  PinInput: 1,
  Skeleton: 1,
  ProfileCard: 0,
}

function rect({ w, h, radius }: Corners, style = '') {
  const [a = 0, b = 0, c = 0, d = 0] = radius ?? []
  if (a === b && a === c && a === d)
    return '<rect width="' + w + '" height="' + h + '" rx="' + a + '" ' + style + '/>'
  const path =
    'M ' +
    a +
    ',0 H ' +
    (w - b) +
    ' Q ' +
    w +
    ',0 ' +
    w +
    ',' +
    b +
    ' V ' +
    (h - c) +
    ' Q ' +
    w +
    ',' +
    h +
    ' ' +
    (w - c) +
    ',' +
    h +
    ' H ' +
    d +
    ' Q 0,' +
    h +
    ' 0,' +
    (h - d) +
    ' V ' +
    a +
    ' Q 0,0 ' +
    a +
    ',0 Z'
  return '<path d="' + path + '" ' + style + '/>'
}

function renderer(data: DesignSpec, brand: string, mode: 'light' | 'dark', isolated = false) {
  const night = mode === 'dark'
  const colors = data[mode]
  const paint = (p: PaintSpec | undefined, attr = 'fill') => {
    if (!p) return attr + '="none"'
    const hex = p.token ? (colors[p.token] ?? p.hex) : p.hex
    const opacity = night ? (p.darkAlpha ?? p.alpha) : p.alpha
    return (
      attr + '="' + hex + '" ' + (attr === 'stop-color' ? 'stop' : attr) + '-opacity="' + opacity + '"'
    )
  }
  const label = (
    str: string,
    x: number,
    y: number,
    size: number,
    color = colors.ink,
    weight = 500,
    anchor = 'start',
  ) =>
    '<text x="' +
    x +
    '" y="' +
    y +
    '" font-size="' +
    size +
    '" font-weight="' +
    weight +
    '" text-anchor="' +
    anchor +
    '" fill="' +
    color +
    '">' +
    safe(str) +
    '</text>'
  const fig = (x: number, y: number) => brand.replace(/<svg\b/, '<svg x="' + x + '" y="' + y + '"')
  function view() {
    const defs: string[] = []
    const pictures = new Set<string>()
    let uid = 0
    function image(photo: Photo, filter = '') {
      if (isolated)
        return (
          '<image x="' +
          number(photo.x) +
          '" y="' +
          number(photo.y) +
          '" width="' +
          photo.w +
          '" height="' +
          photo.h +
          '" preserveAspectRatio="xMidYMid slice" xlink:href="data:image/jpeg;base64,' +
          data.images[photo.src] +
          '" ' +
          filter +
          '/>'
        )
      pictures.add(photo.src)
      return (
        '<use xlink:href="#asset-' +
        photo.src +
        '" width="' +
        photo.w +
        '" height="' +
        photo.h +
        '" x="' +
        number(photo.x) +
        '" y="' +
        number(photo.y) +
        '" ' +
        filter +
        '/>'
      )
    }
    function clip(box: FrameSpec) {
      const id = 'clip' + ++uid
      defs.push('<clipPath id="' + id + '">' + rect(box) + '</clipPath>')
      return ' clip-path="url(#' + id + ')"'
    }
    function render(box: FrameSpec, x = box.x, y = box.y, parent?: Photo): string {
      let inner = ''
      const props = box.clip || box.image ? clip(box) : ''
      let scene = parent ? { ...parent, x: parent.x - x, y: parent.y - y } : undefined
      if (box.icon) {
        const icon = box.icon.replace(/^<svg[^>]*>/, (root) =>
          root
            .replace(/\s(?:width|height)="[^"]*"/g, '')
            .replace('<svg ', '<svg width="' + box.w + '" height="' + box.h + '" '),
        )
        inner += icon.replace(
          /#[0-9a-f]{6}/gi,
          (value) => colors[box.iconTints?.[value.toLowerCase()] ?? ''] ?? value,
        )
      } else if (box.text) {
        const t = box.text
        inner +=
          '<text x="0" y="' +
          number(box.h * 0.5 + t.size * 0.365) +
          '" font-size="' +
          t.size +
          '" letter-spacing="' +
          t.tracking +
          '" font-weight="' +
          t.weight +
          '" ' +
          paint(box.fill) +
          ' xml:space="preserve">' +
          safe(t.content) +
          '</text>'
      } else {
        const shadow = box.shadow?.find((s) => !s.inset && s.blur > 0)
        if (shadow && !box.clip) {
          const id = 'shadow' + ++uid
          defs.push(
            '<filter id="' +
              id +
              '" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="' +
              number(shadow.blur * 0.38) +
              '"/></filter>',
          )
          inner += rect(
            box,
            'transform="translate(' +
              shadow.x +
              ' ' +
              shadow.y +
              ')" ' +
              paint(shadow.color) +
              ' filter="url(#' +
              id +
              ')"',
          )
        }
        if (box.blur && scene) {
          const id = 'frost' + ++uid
          defs.push(
            '<filter id="' +
              id +
              '" x="-40%" y="-40%" width="180%" height="180%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="' +
              number(box.blur * 0.84) +
              '" edgeMode="duplicate"/><feColorMatrix type="saturate" values="1.54"/></filter>',
          )
          inner +=
            '<g aria-label="背景模糊"' +
            clip(box) +
            '>' +
            image(scene, 'filter="url(#' + id + ')"') +
            '</g>'
        }
        if (box.fill) inner += rect(box, paint(box.fill))
        if (box.image && data.images[box.image]) {
          scene = { src: box.image, x: 0, y: 0, w: box.w, h: box.h }
          inner += image(scene)
        }
        if (box.gradient) {
          const id = 'gradient' + ++uid
          const stops = [box.gradient.from, box.gradient.to]
            .map((v, i) => '<stop offset="' + i + '" ' + paint(v, 'stop-color') + '/>')
            .join('')
          defs.push(
            '<linearGradient id="' + id + '" x1="0" x2="0" y1="0" y2="1">' + stops + '</linearGradient>',
          )
          inner += rect(box, 'fill="url(#' + id + ')"')
        }
        if (box.stroke)
          inner += rect(
            box,
            'fill="none" stroke-width="' + box.stroke.width + '" ' + paint(box.stroke.color, 'stroke'),
          )
        for (const child of box.children ?? []) {
          inner += render(child, child.x, child.y, scene)
          if (child.image && child.w >= box.w * 0.8)
            scene = { src: child.image, x: child.x, y: child.y, w: child.w, h: child.h }
        }
      }
      return (
        '<g aria-label="' +
        safe(box.name) +
        '" transform="translate(' +
        x +
        ' ' +
        y +
        ')" opacity="' +
        (box.opacity ?? 1) +
        '"' +
        props +
        '>' +
        inner +
        '</g>'
      )
    }
    function document({ w, h }: Size, content: string, title: string) {
      for (const key of pictures) {
        const wide = ['alps', 'cosmos', 'lake', 'cove'].includes(key)
        const width = wide ? 150 : 100
        defs.unshift(
          '<symbol id="asset-' +
            key +
            '" viewBox="0 0 ' +
            width +
            ' 100" preserveAspectRatio="xMidYMid slice"><image width="' +
            width +
            '" height="100" xlink:href="data:image/jpeg;base64,' +
            data.images[key] +
            '" preserveAspectRatio="xMidYMid slice"/></symbol>',
        )
      }
      return (
        '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="' +
        w +
        '" height="' +
        h +
        '" viewBox="0 0 ' +
        w +
        ' ' +
        h +
        '" font-family="Inter, Arial, PingFang SC, Noto Sans SC, Microsoft YaHei, sans-serif"><title>' +
        safe(title) +
        '</title><defs>' +
        defs.join('') +
        '</defs>' +
        (isolated ? '' : '<rect width="100%" height="100%" fill="' + colors.page + '"/>') +
        content +
        '</svg>'
      )
    }
    return { render, document }
  }
  return { colors, view, fig, label }
}

function extent(box: FrameSpec) {
  let minX = 0,
    minY = 0,
    maxX = box.w,
    maxY = box.h
  function visit(b: FrameSpec, x: number, y: number) {
    const bound = (left: number, top: number, right: number, bottom: number) => {
      minX = Math.min(minX, left)
      minY = Math.min(minY, top)
      maxX = Math.max(maxX, right)
      maxY = Math.max(maxY, bottom)
    }
    const border = (b.stroke?.width ?? 0) / 2
    bound(x - border, y - border, x + b.w + border, y + b.h + border)
    if (b.clip || b.image) return
    const shadow = b.shadow?.find((item) => !item.inset && item.blur > 0)
    if (shadow) {
      const blur = Math.ceil(shadow.blur * 1.1)
      bound(
        x + shadow.x - blur,
        y + shadow.y - blur,
        x + b.w + shadow.x + blur,
        y + b.h + shadow.y + blur,
      )
    }
    for (const layer of b.children ?? []) visit(layer, x + layer.x, y + layer.y)
  }
  visit(box, 0, 0)
  return { x: number(-minX), y: number(-minY), w: number(maxX - minX), h: number(maxY - minY) }
}

export function singleVariant(
  data: DesignSpec,
  id: string,
  index: number,
  mode: 'light' | 'dark',
  scenery: boolean,
) {
  const component = data.components.find((c) => c.id === id)
  const variant = component?.variants[index]
  if (!variant || !component) throw new RangeError('没有找到指定变体')
  const outer = variant.content
  const hasScene = !!outer.image
  const box = hasScene && !scenery ? (outer.children?.[0] ?? outer) : outer
  const frame = extent(box)
  const { render, document } = renderer(data, '', mode, true).view()
  const content = render(box, frame.x, frame.y)
  const name = [
    component.id,
    ...Object.values(variant.props),
    mode,
    ...(scenery && hasScene ? ['scene'] : []),
  ].join('-')
  return {
    markup: document(frame, content, name),
    filename: name + '.svg',
    width: box.w,
    height: box.h,
    viewWidth: frame.w,
    viewHeight: frame.h,
    hasScene,
  }
}

export function screenArtwork(data: DesignSpec, id: string, mode: 'light' | 'dark') {
  const screen = data.screens?.find((entry) => entry.id === id)
  if (!screen) throw new RangeError('没有找到对应场景')
  const { render, document } = renderer(data, '', mode).view()
  return document(screen.content, render(screen.content, 0, 0), screen.title + ' · Luma UI')
}

export function sheets(
  data: DesignSpec,
  brand: string,
  layouts: Record<string, LayoutSpec>,
  mode: 'light' | 'dark',
) {
  const { colors, view, fig, label } = renderer(data, brand, mode)
  const files: Record<string, string> = {}
  const night = mode === 'dark'
  const prefix = night ? 'Dark/' : ''
  const svgFiles: string[] = []
  const plate = (x: number, y: number, w: number, h: number, rad = 19) =>
    '<rect x="' +
    x +
    '" y="' +
    y +
    '" width="' +
    w +
    '" height="' +
    h +
    '" rx="' +
    rad +
    '" fill="' +
    colors.surface +
    '" stroke="' +
    colors.line +
    '"/>'
  const qty = data.components.reduce((sum, c) => sum + c.variants.length, 0)
  const summary = data.components.length + ' 个组件   ·   ' + qty + ' 个变体'
  for (const [index, spec] of data.components.entries()) {
    const title = spec.title + '   ' + spec.id
    const { render, document } = view()
    const sheet = layouts[spec.id]
    let content =
      fig(40, 34) +
      label(title, 96, 68, 30, colors.ink, 700) +
      label(
        'Luma UI   /   ' +
          String(index + 1).padStart(2, '0') +
          '    ·    ' +
          spec.variants.length +
          ' 个变体',
        sheet.w - 42,
        62,
        15,
        colors['muted-ink'],
        550,
        'end',
      ) +
      label(
        spec.description.length > Math.floor((sheet.w - 88) / 15)
          ? spec.description.split('。')[0] + '。'
          : spec.description,
        42,
        107,
        14,
        colors['secondary-ink'],
      )
    for (const [i, v] of spec.variants.entries()) {
      const { x, y, w, h, pos } = sheet.cells[i]
      const name = Object.values(v.props).map(fmt).join('   ·   ')
      content +=
        '<g aria-label="' +
        safe(name) +
        '">' +
        plate(x, y, w, h) +
        render(v.content, pos.x, pos.y) +
        label(name, x + w / 2, y + h - 22, 12, colors['muted-ink'], 500, 'middle') +
        '</g>'
    }
    const filename = String(index + 1).padStart(2, '0') + '-' + spec.id + '.svg'
    svgFiles.push(filename)
    files[prefix + 'SVG/' + filename] = document(sheet, content, title)
  }
  const { document, render } = view()
  const w = 1420,
    cellW = 428,
    gap = 24
  let y = 148
  let content =
    fig(43, 39) +
    label('Luma UI', 99, 74, 34, colors.ink, 750) +
    label('界面组件总览', 46, 115, 18, colors['secondary-ink'], 550) +
    label(summary + '   /   v' + data.version, w - 46, 74, 17, colors['secondary-ink'], 550, 'end')
  for (let i = 0; i < data.components.length; i += 3) {
    const cells = data.components.slice(i, i + 3)
    const items = cells.map((c) => c.variants[overviewChoice[c.id] ?? 0].content)
    const height = Math.max(242, Math.max(...items.map((v) => v.h)) + 100)
    cells.forEach((c, j) => {
      const x = 44 + j * (cellW + gap),
        box = items[j]
      content +=
        '<g aria-label="' +
        safe(c.title) +
        '">' +
        plate(x, y, cellW, height, 22) +
        label(c.title, x + 25, y + 38, 17, colors.ink, 640) +
        label(c.id, x + cellW - 25, y + 38, 14, colors['muted-ink'], 500, 'end') +
        render(box, Math.round(x + (cellW - box.w) / 2), Math.round(y + (height - box.h + 36) / 2)) +
        '</g>'
    })
    y += height + gap
  }
  files[prefix + 'Overview.svg'] = document({ w, h: y + 20 }, content, 'Luma UI · 组件总览')
  const links = svgFiles
    .map(
      (filename, index) =>
        '<a href="SVG/' +
        filename +
        '"><span>' +
        safe(data.components[index].title) +
        ' <small>' +
        data.components[index].id +
        '</small></span><b>' +
        data.components[index].variants.length +
        ' ↗</b></a>',
    )
    .join('\n')
  const screenLinks = (data.screens ?? [])
    .map(({ id, title }) => {
      const path = 'Screens/' + id + '.svg'
      files[prefix + path] = screenArtwork(data, id, mode)
      return (
        '<a href="' +
        path +
        '"><img src="' +
        path +
        '" alt=""><span>' +
        safe(title) +
        ' <small>' +
        id +
        '</small></span><b>↗</b></a>'
      )
    })
    .join('')
  const other = night ? '../index.html' : 'Dark/index.html'
  const themeName = night ? '浅色' : '深色'
  files[prefix + 'index.html'] =
    '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Luma UI · 设计资源</title><style>body{margin:0 auto;padding:40px 20px;max-width:1160px;background:' +
    colors.page +
    ';color:' +
    colors.ink +
    ';font:15px/1.5 system-ui}header{display:flex;gap:12px;align-items:center}h1{margin:0;font-size:26px;letter-spacing:-.04em}p,small,b{color:' +
    colors['secondary-ink'] +
    ';font-weight:450}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(268px,100%),1fr));gap:11px}a{color:' +
    colors['primary-ink'] +
    ';text-decoration:none}p a{display:inline-block;margin-left:14px}section a{border-radius:14px;display:flex;align-items:center;justify-content:space-between;background:' +
    colors.surface +
    ';color:inherit;border:1px solid ' +
    colors.line +
    ';padding:17px;font-weight:600}section a:hover{border-color:' +
    colors.primary +
    '}small{margin-left:6px}b{font-size:13px}h2{font-size:18px;margin:30px 0 16px}.screens a{display:grid;grid-template-columns:1fr auto;row-gap:18px}.screens img{grid-column:1/-1;width:160px;max-width:100%;height:auto;justify-self:center;border-radius:20px;border:1px solid ' +
    colors.line +
    ';box-shadow:0 7px 21px #100f2814}.screens a:hover img{box-shadow:0 10px 25px #100f2829}header svg{width:36px;height:36px;flex:none} h1{line-height:1.25} @media(max-width:609px){body{padding-top:20px}h1{font-size:21px}p a{margin:5px 10px 0 0}.screens{grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}.screens a{padding:8px;font-size:12px;text-align:center;grid-template-columns:1fr;row-gap:10px}.screens img{border-radius:9px}.screens small,.screens b{display:none}}</style><header>' +
    brand +
    '<h1>Luma UI · 设计资源</h1></header><p>' +
    summary +
    ' <a href="Overview.svg">查看总览 ↗</a> <a href="' +
    other +
    '">切换为' +
    themeName +
    '</a></p>' +
    (screenLinks
      ? '<h2>移动端模板　<small>375 × 812 px</small></h2><section class="screens">' +
        screenLinks +
        '</section>'
      : '') +
    '<h2>组件变体</h2><section>' +
    links +
    '</section></html>'
  return files
}
