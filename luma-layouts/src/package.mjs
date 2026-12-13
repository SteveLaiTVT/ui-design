export function documentShell(mark, styles, notices, app, assets, boot) {
  const start =
    '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="color-scheme" content="light dark"><meta name="theme-color" content="#f8f8fb"><link rel="icon" href="' +
    mark +
    '"><title>Luma UI · 多端布局</title>'
  return (
    start +
    '<style id="layout-style">' +
    styles +
    '</style></head><body><div id="root"></div><script id="notices" type="text/plain">' +
    notices +
    '</script><script id="application" type="application/json">' +
    app +
    '</script><script id="assets" type="application/json">' +
    assets +
    '</script><script id="start">' +
    boot +
    '</script></body></html>'
  )
}
