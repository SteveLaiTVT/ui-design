import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  contrastRatio,
  createPalettes,
  createTheme,
  designTokens,
  extractSeeds,
  normalizeSeed,
  themeCSS,
  tones,
} from '../dist/index.js'
import { paletteSeeds } from './values.mjs'

test('seed parsing, validation, and deterministic tokens', () => {
  assert.equal(normalizeSeed('#A6c'), '#aa66cc')
  assert.equal(normalizeSeed(' Ffde40 '), '#ffde40')
  for (const bad of ['x', 'javascript:', 'rgba(2)', 'abcd', '#12345g', ' &#fff', '##abc', ''])
    assert.throws(() => normalizeSeed(bad), TypeError)
  for (const seed of paletteSeeds) {
    const tokens = designTokens({ seed })
    assert.equal(tokens.dark.seed, tokens.light.seed)
    assert.deepEqual(Object.keys(tokens.dark.colors), Object.keys(tokens.light.colors))
    assert.equal(Object.keys(tokens.palettes).length, 5)
    for (const scale of Object.values(createPalettes(seed))) {
      let previous = 0
      for (const tone of tones) {
        assert.match(scale[tone], /^#[0-9a-f]{6}$/)
        const next = contrastRatio(scale[tone], '#000')
        assert(next > previous)
        previous = next
      }
    }
  }
  assert.deepEqual(JSON.parse(readFileSync('dist/tokens.json', 'utf8')), designTokens())
})
test('contrast for 6 signature palettes, achromatic seeds and a broad RGB grid', () => {
  let minimum = 21,
    values = 0
  const check = (tokens, fg, bg, threshold = 4.5) => {
    const ratio = contrastRatio(tokens.colors[fg], tokens.colors[bg])
    values++
    assert(ratio >= threshold, JSON.stringify({ seed: tokens.seed, mode: tokens.mode, fg, bg, ratio }))
    minimum = Math.min(minimum, ratio)
  }
  const scale = [0, 51, 102, 153, 204, 255]
  const samples = new Set(paletteSeeds)
  for (const r of scale)
    for (const g of scale)
      for (const b of scale)
        samples.add('#' + [r, g, b].map((n) => n.toString(16).padStart(2, '0')).join(''))
  for (const seed of samples)
    for (const mode of ['light', 'dark'])
      for (const contrast of ['standard', 'high']) {
        const tokens = createTheme({ seed, mode, contrast })
        check(tokens, 'on-primary', 'primary', contrast === 'high' ? 7 : 4.5)
        check(tokens, 'primary-ink', 'primary-soft')
        check(tokens, 'tertiary', 'tertiary-soft')
        check(tokens, 'secondary', 'surface')
        check(tokens, 'muted-ink', 'page')
        check(tokens, 'ink', 'surface', 7)
        check(tokens, 'secondary-ink', 'subtle')
        check(tokens, 'on-inverse', 'inverse')
        for (const role of ['warning', 'info', 'danger', 'success']) {
          check(tokens, role, 'surface')
          check(tokens, 'on-status', role)
        }
      }
  console.log(
    samples.size + ' seeds, ' + values + ' color pair checks, minimum ' + minimum.toFixed(3) + ':1',
  )
})
test('scales use local color inputs and respect alpha and neutral samples', () => {
  assert.equal(contrastRatio('#fff', '#000'), 21)
  assert.equal(contrastRatio('#000', '#000'), 1)
  const pixels = new Uint8ClampedArray([210, 60, 110, 255, 255, 0, 0, 0, 210, 60, 110, 255])
  assert.equal(extractSeeds(pixels)[0], '#d23c6e')
  assert.equal(extractSeeds(new Uint8Array([100, 100, 100, 255]))[0], '#646464')
  assert.throws(() => extractSeeds(new Uint8ClampedArray([1, 2, 3, 0])))
  const seed = '#ff030d'
  const options = { mode: 'dark', seed, motion: 'reduced', radius: 'rounded', transparency: 'reduced' }
  assert.match(themeCSS(options, '.product'), /^.product \{/)
  assert.match(themeCSS(options), /--lu-glass-fill: 100%/)
  assert.match(themeCSS(options), /--lu-motion-normal: 0ms/)
  assert.equal(
    createTheme({ seed: '#fff' }).colors.primary,
    createTheme({ seed: '#181818' }).colors.primary,
  )
})
