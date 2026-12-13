import type { Config } from './model'
import { documentShell } from './package.mjs'

const script = (id: string) => document.getElementById(id)?.textContent ?? ''
const compiled = JSON.parse(script('application')) as { js: string; css: string }
const safe = (s: string) => s.replace(/<\/script/gi, '<\\/script')
const mark = window.__ART__['mark.svg']
const meta =
  '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="color-scheme" content="light dark"><link rel="icon" href="' +
  mark +
  '"><title>Luma UI · 自适应界面</title>'
export function demo(config: Config, embedded: boolean) {
  const data = embedded ? 'window.parent.__ART__' : script('assets')
  const source = embedded ? 'window.parent.location.href.split("#")[0]' : 'location.href.split("#")[0]'
  const notices = embedded
    ? ''
    : '<script type="text/plain" id="notices">' + safe(script('notices')) + '</script>'
  const x =
    'window.__CONFIG__=' +
    JSON.stringify(config) +
    ';window.__TOOL__=' +
    embedded +
    ';window.__ART__=' +
    data +
    ';window.__LUMA_URL__=' +
    source +
    ';'
  return (
    '<!doctype html><html lang="zh-CN"><head>' +
    meta +
    '<style>' +
    compiled.css +
    '</style></head><body><div id="root"></div>' +
    notices +
    '<script>' +
    safe(x + compiled.js) +
    '</script></body></html>'
  )
}

export function storeFile(name: string, body: string, type = 'text/html;charset=utf-8') {
  const src = URL.createObjectURL(new Blob([body], { type }))
  const a = document.createElement('a')
  a.href = src
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(src), 10000)
}
export const saveStudio = () =>
  storeFile(
    'Luma-Layouts.html',
    documentShell(
      mark,
      script('layout-style'),
      script('notices'),
      script('application'),
      script('assets'),
      script('start'),
    ),
  )
