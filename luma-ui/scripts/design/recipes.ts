type ColorMap = Record<string, string>

const channels = (color: string) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16))
const mix = (a: string, b: string, t: number) =>
  '#' +
  channels(a)
    .map((v, i) =>
      Math.round(v * t + channels(b)[i] * (1 - t))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')

export function recipes(colors: ColorMap, dark: boolean) {
  const derived: ColorMap = {
    'mix/primary-outline': mix(colors.primary, colors.line, 0.5),
    'mix/switch-track': mix(colors.ink, colors.subtle, 0.14),
    'mix/check-border': mix(colors.ink, colors.border, 0.12),
    'navigation/plate': dark ? '#14141b' : '#ffffff',
    'navigation/active': dark ? '#1c1c2b' : '#ffffff',
    'navigation/rest': dark ? '#ffffff' : '#26272c',
  }
  for (const k of ['success', 'warning', 'danger', 'info']) {
    derived['mix/' + k + '-soft'] = mix(colors[k], colors.surface, 0.1)
    derived['mix/' + k + '-outline'] = mix(colors[k], colors.line, 0.5)
    derived['mix/' + k + '-alert'] = mix(colors[k], colors.line, 0.4)
    derived['mix/' + k + '-toast'] = mix(colors[k], colors['on-inverse'], 0.62)
  }
  return derived
}

export function nearby(a: string, b: string) {
  return channels(a).every((v, i) => Math.abs(v - channels(b)[i]) <= 1)
}
