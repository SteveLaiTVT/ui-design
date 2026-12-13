export function layout(spec) {
  const entries = spec.variants
  const total = entries.length
  const colMax = Math.max(...entries.map((v) => v.content.w))
  const dimension = Object.values(entries[0].props).length
  let columns = Math.max(1, Math.min(total, Math.floor(1272 / (Math.max(182, colMax) + 44))))
  if (spec.id === 'Button') columns = 6
  if (total % columns && columns > 3 && total % 3 === 0) columns = 3
  if (total % columns && total % 2 === 0 && columns === 3) columns = 2
  if (total === 4) columns = 2
  if (total === 9) columns = 3
  if (total === 20) columns = 5
  if (total === 27) columns = 3
  const gutter = 20,
    padding = 42
  const cellW = Math.max(
    Math.ceil(colMax + 46),
    Math.min(
      dimension > 2 ? 264 : 308,
      Math.floor((1320 - padding * 2 - gutter * (columns - 1)) / columns),
    ),
  )
  const rowCount = Math.ceil(total / columns)
  let top = 136
  const cells = []
  for (let row = 0; row < rowCount; row++) {
    const slice = entries.slice(row * columns, (row + 1) * columns)
    const h = Math.max(136, Math.ceil(Math.max(...slice.map((v) => v.content.h)) + 94))
    for (let col = 0; col < slice.length; col++) {
      const item = slice[col]
      const x = padding + col * (cellW + gutter)
      const pos = {
        x: Math.round(x + (cellW - item.content.w) / 2),
        y: Math.round(top + (h - 33 - item.content.h) / 2),
      }
      cells.push({ x, y: top, w: cellW, h, pos })
    }
    top += h + gutter
  }
  return { w: padding * 2 + columns * cellW + (columns - 1) * gutter, h: top + padding - gutter, cells }
}
