import type { ComponentSpec, DesignSpec, FrameSpec, PaintSpec } from './model'

type Cell = { x: number; y: number; w: number; h: number; pos: Vector }
type Layout = { w: number; h: number; cells: Cell[] }
type Scale = { size: number; line: number; weight: number; tracking: number }
declare const KIT: DesignSpec
declare const SHEETS: Record<string, Layout>
declare const WORDMARK: string
declare const TYPOGRAPHY: Record<string, Scale>
declare const DIMENSIONS: Record<string, number>

const fonts: Record<string, FontName> = {}
const pictures: Record<string, string> = {}
const variables: Record<string, Variable> = {}
const issues = new Set<string>()
type NativeBox = FrameNode | ComponentNode
const rgb = (hex: string): RGB => ({
  r: parseInt(hex.slice(1, 3), 16) / 255,
  g: parseInt(hex.slice(3, 5), 16) / 255,
  b: parseInt(hex.slice(5, 7), 16) / 255,
})
const rgba = (p: PaintSpec): RGBA => ({ ...rgb(p.hex), a: p.alpha })
const hex = (color: RGB) =>
  '#' +
  [color.r, color.g, color.b]
    .map((v) =>
      Math.round(v * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')
const role = (name: string): PaintSpec => ({ hex: KIT.light[name], token: name, alpha: 1 })

async function prepareFonts() {
  const available = (await figma.listAvailableFontsAsync()).map((f) => f.fontName)
  const latin = ['Inter', 'Roboto', 'Arial']
  const chinese = [
    'PingFang SC',
    'Noto Sans SC',
    'Noto Sans CJK SC',
    'Source Han Sans SC',
    'Microsoft YaHei',
    'Microsoft YaHei UI',
    'Hiragino Sans GB',
  ]
  const styles = [
    ['Regular', 'Normal', 'Book', '400'],
    ['Medium', '500', 'Regular'],
    ['SemiBold', 'Semi Bold', 'DemiBold', 'Medium', 'Bold', 'Regular'],
    ['Bold', 'Heavy', '700', 'SemiBold', 'Medium', 'Regular'],
  ]
  const select = (families: string[], target: string[]) => {
    for (const family of families) {
      const all = available.filter((f) => f.family === family)
      for (const style of target) {
        const match = all.find((f) => f.style.toLowerCase() === style.toLowerCase())
        if (match) return match
      }
      if (all.length) return all[0]
    }
  }
  const fallback = select(latin, styles[0]) ?? available[0]
  if (!fallback) throw new Error('当前文档没有可用字体')
  await figma.loadFontAsync(fallback)
  for (const [i, style] of styles.entries()) {
    for (const locale of ['en', 'zh']) {
      const chosen = select(locale === 'zh' ? chinese : latin, style) ?? select(latin, style) ?? fallback
      const key = locale + i
      try {
        await figma.loadFontAsync(chosen)
        fonts[key] = chosen
      } catch {
        fonts[key] = fallback
        issues.add('字体替代')
      }
    }
  }
}
function font(str: string, weight: number) {
  const family = /[\u3000-\u9fff\uff00-\uffef]/.test(str) ? 'zh' : 'en'
  return fonts[family + (weight < 475 ? 0 : weight < 550 ? 1 : weight < 675 ? 2 : 3)]
}
function styles() {
  try {
    const collection = figma.variables.createVariableCollection('Luma UI / Color')
    const light = collection.defaultModeId
    collection.renameMode(light, 'Light')
    let dark: string | undefined
    try {
      dark = collection.addMode('Dark')
    } catch {
      issues.add('仅浅色变量')
    }
    for (const name of Object.keys(KIT.light)) {
      const item = figma.variables.createVariable(name, collection, 'COLOR')
      item.setValueForMode(light, rgb(KIT.light[name]))
      if (dark) item.setValueForMode(dark, rgb(KIT.dark[name]))
      variables[name] = item
    }
    const sizes = figma.variables.createVariableCollection('Luma UI / Dimensions')
    for (const [name, num] of Object.entries(DIMENSIONS)) {
      const size = figma.variables.createVariable(name, sizes, 'FLOAT')
      size.setValueForMode(sizes.defaultModeId, num)
    }
  } catch {
    issues.add('部分变量使用固定值')
  }
  try {
    for (const [name, value] of Object.entries(TYPOGRAPHY)) {
      const style = figma.createTextStyle()
      style.name = 'Luma UI / ' + name
      style.fontName = font('正文', value.weight)
      style.fontSize = value.size
      style.lineHeight = { unit: 'PIXELS', value: value.line }
      style.letterSpacing = { unit: 'PERCENT', value: value.tracking * 100 }
    }
  } catch {
    issues.add('文字样式使用本地属性')
  }
}
function bind(paint: SolidPaint, token?: string): SolidPaint {
  if (token && variables[token]) {
    try {
      return figma.variables.setBoundVariableForPaint(paint, 'color', variables[token])
    } catch {
      issues.add('部分色值使用固定值')
    }
  }
  return paint
}
function solid(p: PaintSpec): SolidPaint {
  return bind({ type: 'SOLID', color: rgb(p.hex), opacity: p.alpha }, p.token)
}
function shape(node: NativeBox, box: FrameSpec) {
  node.resizeWithoutConstraints(box.w, box.h)
  node.name = box.name
  node.clipsContent = !!box.clip
  if (box.radius) {
    const [tl, tr, br, bl] = box.radius
    node.topLeftRadius = tl
    node.topRightRadius = tr
    node.bottomRightRadius = br
    node.bottomLeftRadius = bl
  }
  const fills: Paint[] = []
  if (box.fill) fills.push(solid(box.fill))
  if (box.image && pictures[box.image])
    fills.push({ type: 'IMAGE', scaleMode: 'FILL', imageHash: pictures[box.image] })
  if (box.gradient)
    fills.push({
      type: 'GRADIENT_LINEAR',
      gradientTransform: [
        [0, 1, 0],
        [-1, 0, 1],
      ],
      gradientStops: [
        { position: 0, color: rgba(box.gradient.from) },
        { position: 1, color: rgba(box.gradient.to) },
      ],
    })
  node.fills = fills
  if (box.stroke) {
    node.strokes = [solid(box.stroke.color)]
    node.strokeAlign = 'INSIDE'
    node.strokeWeight = box.stroke.width
  }
  node.opacity = box.opacity ?? 1
  const effects: Effect[] = []
  for (const fx of box.shadow ?? []) {
    effects.push({
      type: fx.inset ? 'INNER_SHADOW' : 'DROP_SHADOW',
      color: rgba(fx.color),
      radius: fx.blur,
      offset: { x: fx.x, y: fx.y },
      spread: fx.spread,
      visible: true,
      blendMode: 'NORMAL',
    })
  }
  if (box.blur)
    effects.push({ type: 'BACKGROUND_BLUR', blurType: 'NORMAL', radius: box.blur, visible: true })
  if (effects.length) node.effects = effects
}
function textLayer(parent: NativeBox, box: FrameSpec) {
  const t = box.text!
  const node = figma.createText()
  parent.appendChild(node)
  node.fontName = font(t.content, t.weight)
  node.fontSize = t.size
  node.letterSpacing = { unit: 'PIXELS', value: t.tracking }
  node.lineHeight = { unit: 'PIXELS', value: box.h }
  node.textAutoResize = 'WIDTH_AND_HEIGHT'
  node.characters = t.content
  node.name = box.name
  node.fills = [solid(box.fill ?? role('ink'))]
  node.x = box.x
  node.y = box.y + (box.h - node.height) / 2
  node.opacity = box.opacity ?? 1
  return node
}
function label(
  parent: NativeBox,
  str: string,
  x: number,
  y: number,
  size = 14,
  weight = 500,
  token = 'ink',
  alignment: 'left' | 'right' | 'center' = 'left',
) {
  const node = textLayer(parent, {
    name: str,
    x,
    y,
    w: 1,
    h: size * 1.36,
    fill: role(token),
    text: { content: str, size, weight, tracking: 0 },
  })
  if (alignment === 'center') node.x -= node.width / 2
  if (alignment === 'right') node.x -= node.width
  return node
}
function tintIcon(node: SceneNode, colors: Record<string, string>) {
  const update = (list: readonly Paint[]) =>
    list.map((p) => (p.type === 'SOLID' ? bind(p, colors[hex(p.color)]) : p))
  if ('fills' in node && node.fills !== figma.mixed && node.fills.length) node.fills = update(node.fills)
  if ('strokes' in node && node.strokes.length) node.strokes = update(node.strokes)
  if ('children' in node) node.children.forEach((c) => tintIcon(c, colors))
}
function add(parent: NativeBox, box: FrameSpec) {
  if (box.text) return textLayer(parent, box)
  if (box.icon) {
    const icon = figma.createNodeFromSvg(box.icon)
    parent.appendChild(icon)
    icon.rescale(box.w / icon.width)
    icon.name = box.name
    icon.x = box.x
    icon.y = box.y
    icon.opacity = box.opacity ?? 1
    if (box.iconTints) tintIcon(icon, box.iconTints)
    return icon
  }
  const layer = figma.createFrame()
  parent.appendChild(layer)
  shape(layer, box)
  layer.x = box.x
  layer.y = box.y
  box.children?.forEach((child) => add(layer, child))
  return layer
}

function card(parent: FrameNode, x: number, y: number, w: number, h: number, name: string) {
  return add(parent, {
    name,
    x,
    y,
    w,
    h,
    fill: role('surface'),
    radius: [20, 20, 20, 20],
    stroke: { width: 1, color: role('line') },
  })
}
function title(board: FrameNode, name: string, detail: string) {
  const mark = figma.createNodeFromSvg(WORDMARK)
  board.appendChild(mark)
  mark.name = 'Luma UI'
  mark.x = 40
  mark.y = 34
  label(board, name, 96, 36, 30, 700)
  label(board, detail, board.width - 42, 47, 14, 500, 'muted-ink', 'right')
}

function base(root: FrameSpec) {
  let box = root.children![0]
  let x = box.x,
    y = box.y
  while (
    box.children?.length === 1 &&
    !box.fill &&
    !box.stroke &&
    !box.image &&
    !box.clip &&
    !box.shadow &&
    !box.gradient
  ) {
    const child = box.children[0]
    if (child.icon || child.text) break
    x += child.x
    y += child.y
    box = child
  }
  return { x, y, box }
}
function autoLayout(component: ComponentNode, box: FrameSpec, id: string) {
  if (!['Button', 'Tag'].includes(id) || !box.children?.length) return
  const first = box.children[0]
  const last = box.children[box.children.length - 1]
  component.layoutMode = 'HORIZONTAL'
  component.primaryAxisSizingMode = 'AUTO'
  component.counterAxisSizingMode = 'FIXED'
  component.counterAxisAlignItems = 'CENTER'
  component.primaryAxisAlignItems = 'CENTER'
  component.paddingLeft = Math.max(0, first.x)
  component.paddingRight = Math.max(0, box.w - last.x - last.w)
  component.itemSpacing = box.children.length === 2 ? Math.max(0, last.x - first.x - first.w) : 0
}
function boardAt(page: PageNode, name: string, pos: Vector, w: number, h: number) {
  const board = figma.createFrame()
  page.appendChild(board)
  shape(board, { name, x: pos.x, y: pos.y, w, h, fill: role('page'), radius: [28, 28, 28, 28] })
  board.x = pos.x
  board.y = pos.y
  return board
}
function sheet(page: PageNode, spec: ComponentSpec, pos: Vector, index: number) {
  const layout = SHEETS[spec.id]
  const num = String(index + 1).padStart(2, '0')
  const board = boardAt(page, num + ' / ' + spec.title + ' · ' + spec.id, pos, layout.w, layout.h)
  title(
    board,
    spec.title + '   ' + spec.id,
    'Luma UI    /    ' + num + '    ·    ' + spec.variants.length + ' 个变体',
  )
  label(board, spec.description, 42, 89, 14, 400, 'secondary-ink')
  const variants: ComponentNode[] = []
  const positions: Vector[] = []
  spec.variants.forEach((v, i) => {
    const cell = layout.cells[i]
    const name = Object.entries(v.props)
      .map(([key, val]) => key + '=' + val)
      .join(', ')
    card(board, cell.x, cell.y, cell.w, cell.h, name + ' · 底板')
    if (v.content.image) {
      add(board, {
        ...v.content,
        children: [],
        x: cell.pos.x,
        y: cell.pos.y,
        name: '背景图 · ' + v.content.image,
      })
    }
    label(
      board,
      Object.values(v.props).join('   ·   '),
      cell.x + cell.w / 2,
      cell.y + cell.h - 35,
      12,
      500,
      'muted-ink',
      'center',
    )
    const { x, y, box } = base(v.content)
    const component = figma.createComponent()
    board.appendChild(component)
    shape(component, box)
    component.name = name
    component.description = spec.description
    box.children?.forEach((child) => add(component, child))
    autoLayout(component, box, spec.id)
    component.x = cell.pos.x + x + (box.w - component.width) / 2
    component.y = cell.pos.y + y
    variants.push(component)
    positions.push({ x: component.x, y: component.y })
  })
  const group = figma.combineAsVariants(variants, board)
  group.name = 'Luma / ' + spec.group + ' / ' + spec.id
  group.description = spec.description
  group.fills = []
  group.strokes = []
  group.clipsContent = false
  group.resizeWithoutConstraints(layout.w - 64, layout.h - 150)
  group.x = 32
  group.y = 122
  variants.forEach((component, i) => {
    component.x = positions[i].x - group.x
    component.y = positions[i].y - group.y
  })
  return board
}
function foundations(page: PageNode, count: number) {
  const board = boardAt(page, '00 / Luma UI · 设计基础', { x: 0, y: 0 }, 1320, 1198)
  title(
    board,
    'Luma UI',
    'v' + KIT.version + '    ·    ' + KIT.components.length + ' 组组件    ·    ' + count + ' 个变体',
  )
  label(board, '界面颜色', 42, 109, 22, 650)
  const keys = Object.keys(KIT.light).filter((k) => !k.includes('/'))
  keys.forEach((k, i) => {
    const x = 42 + (i % 5) * 250,
      y = 155 + Math.floor(i / 5) * 94
    card(board, x, y, 232, 78, k + ' · 底板')
    add(board, {
      x: x + 14,
      y: y + 15,
      w: 48,
      h: 48,
      name: k,
      radius: [14, 14, 14, 14],
      fill: role(k),
      stroke: { width: 0.7, color: { hex: '#7f808a', alpha: 0.2 } },
    })
    label(board, k, x + 76, y + 16, 14, 600)
    label(
      board,
      KIT.light[k].toUpperCase() + '  /  ' + KIT.dark[k].toUpperCase(),
      x + 76,
      y + 41,
      12,
      400,
      'muted-ink',
    )
  })
  label(board, '文字层级', 42, 745, 22, 650)
  Object.entries(TYPOGRAPHY).forEach(([name, v], i) => {
    const y = 793 + i * 54
    label(board, name, 44, y + 8, 15, 550, 'secondary-ink')
    label(board, '留住每一次心动   Luma UI', 222, y, v.size, v.weight)
    label(
      board,
      v.size + ' px    /    ' + v.line + ' px    ·    ' + v.weight,
      1278,
      y + 8,
      14,
      450,
      'muted-ink',
      'right',
    )
  })
  return board
}
function mobileTemplates(page: PageNode, x: number) {
  if (!KIT.screens?.length) return 0
  const board = boardAt(page, '00 / Luma UI · 移动端模板', { x, y: 0 }, 1320, 1016)
  title(board, '移动端模板', '375 × 812 px    ·    3 个场景')
  for (const [i, spec] of KIT.screens.entries()) {
    const left = 42 + i * 430
    label(board, spec.title + '   ' + spec.id, left, 108, 16, 600)
    add(board, { ...spec.content, x: left, y: 152, name: spec.title + ' / ' + spec.id })
  }
  return board.height + 130
}

async function run() {
  await prepareFonts()
  for (const [key, encoded] of Object.entries(KIT.images))
    pictures[key] = figma.createImage(figma.base64Decode(encoded)).hash
  const page = figma.createPage()
  page.name = 'Luma UI · v' + KIT.version
  await figma.setCurrentPageAsync(page)
  styles()
  const count = KIT.components.reduce((sum, c) => sum + c.variants.length, 0)
  const cover = foundations(page, count)
  const width = Math.max(1320, ...Object.values(SHEETS).map((s) => s.w)) + 130
  const ends = [cover.height + 130, mobileTemplates(page, width), 0, 0]
  for (const [i, spec] of KIT.components.entries()) {
    const col = ends.indexOf(Math.min(...ends))
    const board = sheet(page, spec, { x: col * width, y: ends[col] }, i)
    ends[col] += board.height + 130
    if (i % 4 === 3) await new Promise<void>((done) => setTimeout(done, 5))
  }
  figma.viewport.scrollAndZoomIntoView([cover])
  const note = issues.size ? ' · ' + [...issues].join('，') : ''
  figma.closePlugin('Luma UI · 已创建 ' + KIT.components.length + ' 组组件，' + count + ' 个变体' + note)
}
run().catch((err) =>
  figma.closePlugin('Luma UI · 导入中止，' + String(err?.message ?? err).slice(0, 180)),
)
