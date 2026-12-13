import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import * as ui from '../dist/index.js'
import { components } from '../src/site/catalog.ts'

test('documented components ship in the public package', () => {
  for (const c of components) assert(ui[c.id], c.id)
  for (const extra of [
    'IconButton',
    'AvatarGroup',
    'Text',
    'Stack',
    'Spinner',
    'LumaProvider',
    'ThemeContainer',
    'ToastProvider',
    'DialogClose',
    'PopoverClose',
  ]) {
    assert.ok(ui[extra], extra)
  }
})
test('provider and representative consumer components render without a DOM', () => {
  const names = [
    { label: '山', value: 'mountains' },
    { label: '海', value: 'sea' },
  ]
  const list = [
    h(ui.Button, { loading: true }, '发送'),
    h(ui.ControlPanel, { items: [{ type: 'switch', label: '夜间阅读', icon: '☾' }] }),
    h(ui.Input, { label: '邮箱', error: '请重试', required: true }),
    h(ui.Checkbox, { label: '偏好', indeterminate: true }),
    h(ui.Slider, { min: -1, max: 1, defaultValue: 0.5, step: 0.1, 'aria-label': '范围' }),
    h(ui.Progress, { value: 230, label: '上传' }),
    h(ui.Select, { options: names, defaultValue: 'sea' }),
    h(ui.Segmented, { options: names, defaultValue: 'mountains' }),
    h(ui.Surface, { material: 'liquid', refraction: 20 }, '玻璃'),
    h(ui.Calendar, { defaultValue: '2028-02-29', min: '2028-02-01', max: '2028-02-29' }),
    h(ui.MusicPlayer, { tracks: [{ src: './sample.mp3', title: 'Violet Hour', artist: 'Mira Lane' }] }),
    h(ui.Dialog, { title: '示例', trigger: h(ui.Button, null, '打开') }),
    h(ui.Tag, { intent: 'warning' }, '预览'),
  ]
  const html = renderToString(h(ui.LumaProvider, { seed: '#7055ff', mode: 'dark' }, ...list))
  assert.match(html, /data-color-mode="dark"/)
  assert.match(html, /aria-busy="true"/)
  assert.match(html, /role="switch"/)
  assert.match(html, /aria-invalid="true"/)
  assert.match(html, /aria-checked="mixed"/)
  assert.match(html, /aria-valuenow="100"/)
  assert.match(html, /data-date="2028-02-29"/)
  assert.match(html, /Violet Hour/)
  assert.match(html, /feDisplacementMap/)
})
test('local dates, month-only defaults and leap years keep one focusable date', () => {
  const cases = [
    [{ defaultMonth: '2028-02' }, 29, '2028-02-01'],
    [{ defaultMonth: '2100-02' }, 28, '2100-02-01'],
    [{ defaultMonth: '2000-02' }, 29, '2000-02-01'],
    [{ defaultMonth: '2025-11-03' }, 30, '2025-11-03'],
    [{ defaultMonth: '0099-06' }, 30, '0099-06-01'],
    [{ defaultMonth: '0001-01' }, 31, '0001-01-01'],
    [{ defaultMonth: '9999-12' }, 31, '9999-12-01'],
    [{ defaultMonth: 'bad', min: '2030-01-12', max: '2030-01-12' }, 31, '2030-01-12'],
    [{ defaultValue: '2025-02-31', defaultMonth: '2025-02' }, 28, '2025-02-01'],
    [{ value: '2028-02-29', min: '2028-03-01' }, 31, '2028-03-01'],
    [{ value: '2028-02-29', max: '2028-01-31' }, 31, '2028-01-31'],
  ]
  for (const [props, days, focus] of cases) {
    const html = renderToString(h(ui.Calendar, props))
    assert.equal(html.match(/data-date=/g).length, days, focus)
    assert.equal(html.match(/tabindex="0"/gi).length, 1, focus)
    assert.ok(html.toLowerCase().includes('tabindex="0" data-date="' + focus + '"'), focus)
    assert.doesNotMatch(html, /invalid date|nan/i)
  }
})
test('numeric controls have finite, clamped accessibility values', () => {
  const range = (props) => renderToString(h(ui.Slider, { ...props, showValue: true }))
  assert.match(range({ min: 2.1, max: 4.3, step: 0.5, defaultValue: 4.3 }), /aria-valuetext="4.1"/)
  assert.match(range({ min: -5, max: 5, step: 0.25, defaultValue: -0.625 }), /aria-valuetext="-0.5"/)
  const progress = renderToString(h(ui.Progress, { value: NaN, max: Infinity, showValue: true }))
  assert.match(progress, /aria-valuenow="0"/)
  assert.match(progress, /aria-valuemax="100"/)
  const rated = renderToString(h(ui.Rating, { max: Infinity, value: 8.4, readOnly: true }))
  assert.match(rated, /5 \/ 5/)
  assert.match(
    renderToString(h(ui.Pagination, { pages: 5.5, defaultValue: 7.1, variant: 'compact' })).replace(
      /<!-- -->/g,
      '',
    ),
    /5 \/ 5/,
  )
  for (const component of [ui.Rating, ui.Pagination, ui.Slider, ui.Stepper, ui.Progress]) {
    const props =
      component === ui.Pagination
        ? { pages: NaN, value: Infinity }
        : { min: NaN, max: Infinity, step: -1, value: NaN }
    if (component === ui.Progress || component === ui.Rating) {
      delete props.min
      delete props.step
    }
    const html = renderToString(h(component, props))
    assert.doesNotMatch(html, /NaN|Infinity/)
  }
})
