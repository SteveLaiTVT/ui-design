import { recipes, nearby } from './recipes.ts'
export function bindModes(light, dark) {
  const roles = new Map(Object.keys(light).map((role) => [light[role] + dark[role], role]))
  const recipesLight = recipes(light, false),
    recipesDark = recipes(dark, true)
  const mixed = new Map()
  function roleFor(a, b) {
    if (!a || !b) return
    const pair = a + b
    if (roles.has(pair)) return roles.get(pair)
    if (a === b) return
    if (!mixed.has(pair)) {
      const key =
        Object.keys(recipesLight).find(
          (name) => nearby(a, recipesLight[name]) && nearby(b, recipesDark[name]),
        ) ?? 'derived/' + String(mixed.size + 1).padStart(2, '0') + '-' + a.slice(1)
      mixed.set(pair, key)
      light[key] = a
      dark[key] = b
    }
    return mixed.get(pair)
  }
  function paint(a, b) {
    if (!a) return
    if (b && a.alpha !== b.alpha) a.darkAlpha = b.alpha
    const role = roleFor(a.hex, b?.hex)
    if (role) a.token = role
    else delete a.token
  }
  function match(a, b) {
    paint(a.fill, b?.fill)
    a.shadow?.forEach((shadow, i) => paint(shadow.color, b?.shadow?.[i]?.color))
    paint(a.stroke?.color, b?.stroke?.color)
    if (a.icon && b?.icon) {
      const colors = (s) =>
        Array.from(s.matchAll(/\b(?:stroke|fill)="(#[a-f0-9]{6})"/gi), (r) => r[1].toLowerCase())
      const first = colors(a.icon)
      const other = colors(b.icon)
      if (first.length === other.length)
        first.forEach((color, i) => {
          const role = roleFor(color, other[i])
          if (role) (a.iconTints ??= {})[color] = role
        })
    }
    a.children?.forEach((item, i) => match(item, b?.children?.[i]))
  }
  return match
}
