import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'
import { designTokens, tokenDocument } from '../lib'
import type { LumaTheme } from '../lib'
import type { DesignSpec, FrameSpec, LayoutSpec, PaintSpec } from '../../scripts/design/model'
import { sheets, singleVariant, screenArtwork } from '../../scripts/design/sheets'
import { recipes } from '../../scripts/design/recipes'

function readLine<T>(code: string, name: string): T {
  const start = 'var ' + name + ' = '
  const from = code.indexOf(start)
  const to = code.indexOf(';\n', from)
  if (from < 0 || to < 0) throw new Error('无法读取设计模板')
  return JSON.parse(code.slice(from + start.length, to))
}
function replaceLine(code: string, name: string, data: unknown) {
  const from = code.indexOf('var ' + name + ' = ')
  const to = code.indexOf(';\n', from)
  if (from < 0 || to < 0) throw new Error('无法读取设计模板')
  return code.slice(0, from) + 'var ' + name + ' = ' + JSON.stringify(data) + code.slice(to)
}
function updateLayers(data: DesignSpec, theme: LumaTheme) {
  function paint(value?: PaintSpec) {
    if (value?.token) value.hex = data.light[value.token] ?? value.hex
  }
  function update(box: FrameSpec) {
    paint(box.fill)
    paint(box.stroke?.color)
    box.shadow?.forEach((s) => paint(s.color))
    if (box.icon && box.iconTints) {
      const tints = box.iconTints
      const updated: Record<string, string> = {}
      box.icon = box.icon.replace(/#[0-9a-f]{6}/gi, (original) => {
        const name = tints[original.toLowerCase()]
        const next = data.light[name]
        if (name && next) {
          updated[next] = name
          return next
        }
        return original
      })
      box.iconTints = updated
    }
    if (theme.radius !== 'regular' && box.radiusModes?.[theme.radius])
      box.radius = box.radiusModes[theme.radius]
    if (box.blur && theme.transparency === 'reduced') {
      delete box.gradient
      delete box.blur
      if (box.fill) {
        box.fill.alpha = 1
        delete box.fill.darkAlpha
      }
    }
    box.children?.forEach(update)
  }
  for (const c of data.components) for (const v of c.variants) update(v.content)
  for (const screen of data.screens ?? []) update(screen.content)
}

let cached: Promise<Uint8Array> | undefined
function getTemplate(url: string) {
  cached ??= fetch(url)
    .then(async (request) => {
      if (!request.ok) throw new Error('设计模板暂时不可用')
      return new Uint8Array(await request.arrayBuffer())
    })
    .catch((error) => {
      cached = undefined
      throw error
    })
  return cached
}

function applyTheme(theme: LumaTheme, data: DesignSpec) {
  const tokens = designTokens(theme)
  for (const mode of ['light', 'dark'] as const) {
    const colors = tokens[mode].colors
    Object.assign(data[mode], colors, recipes(colors, mode === 'dark'))
  }
  updateLayers(data, theme)
  return tokens
}

export async function componentArtwork(theme: LumaTheme, url: string, id: string) {
  const plugin = 'Figma/code.js'
  const files = unzipSync(await getTemplate(url), { filter: ({ name }) => name === plugin })
  const data = readLine<DesignSpec>(strFromU8(files[plugin]), 'KIT')
  const component = data.components.find((c) => c.id === id)
  if (!component) throw new Error('缺少该组件的设计变体')
  data.screens = []
  data.components = [component]
  applyTheme(theme, data)
  return {
    variants: component.variants.map((v) => v.props),
    surface: { light: data.light.surface, dark: data.dark.surface },
    draw: (index: number, mode: 'light' | 'dark', scene: boolean) =>
      singleVariant(data, id, index, mode, scene),
  }
}

export async function sceneDrawing(theme: LumaTheme, url: string, key: string) {
  const plugin = 'Figma/code.js'
  const files = unzipSync(await getTemplate(url), { filter: ({ name }) => name === plugin })
  const data = readLine<DesignSpec>(strFromU8(files[plugin]), 'KIT')
  const id = key[0].toUpperCase() + key.slice(1)
  data.components = []
  applyTheme(theme, data)
  return { filename: id + '-' + theme.mode + '.svg', svg: screenArtwork(data, id, theme.mode) }
}
export async function themedDesignKit(theme: LumaTheme, url: string) {
  const entries = unzipSync(await getTemplate(url), {
    filter: ({ name }) =>
      !name.startsWith('SVG/') &&
      !name.startsWith('Screens/') &&
      !name.startsWith('Dark/') &&
      name !== 'Overview.svg',
  })
  const plugin = 'Figma/code.js'
  let code = strFromU8(entries[plugin])
  const data = readLine<DesignSpec>(code, 'KIT')
  const boards = readLine<Record<string, LayoutSpec>>(code, 'SHEETS')
  const brand = readLine<string>(code, 'WORDMARK')
  const sizes = readLine<Record<string, number>>(code, 'DIMENSIONS')
  const tokens = applyTheme(theme, data)
  for (const [name, dimension] of Object.entries(tokens.radius)) sizes['radius/' + name] = dimension
  code = replaceLine(code, 'KIT', data)
  code = replaceLine(code, 'DIMENSIONS', sizes)
  entries[plugin] = strToU8(code)
  entries['tokens.json'] = strToU8(JSON.stringify(tokens, null, 2))
  entries['luma.tokens.json'] = strToU8(JSON.stringify(tokenDocument(theme), null, 2))
  for (const mode of ['light', 'dark'] as const) {
    const images = sheets(data, brand, boards, mode)
    for (const [name, body] of Object.entries(images)) entries[name] = strToU8(body)
    await new Promise((resolve) => setTimeout(resolve, 0))
  }
  return new Blob([Uint8Array.from(zipSync(entries, { level: 3 }))], { type: 'application/zip' })
}
