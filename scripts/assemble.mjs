import { readFile, writeFile, mkdir, rm, cp, copyFile, readdir, rename } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { saveZip, collect } from '../luma-ui/scripts/files.mjs'

const withBook = process.argv.includes('--release')
const stage = '.work/collection'
const assets = stage + '/downloads/'
const packages = 'luma-ui/site-dist/downloads/'
const entry = {
  ui: 'Luma-UI.html',
  layouts: 'Luma-Layouts.html',
  todo: 'Luma-Todo.html',
  classic: 'Luma-Todo-Classic.html',
}
const source = {
  ui: 'luma-ui/release/',
  layouts: 'luma-layouts/output/',
  todo: 'luma-todo/release/',
  classic: 'luma-todo/release/',
}
await rm(stage, { recursive: true, force: true })
for (const dir of ['downloads', 'images', ...Object.keys(entry)])
  await mkdir(stage + '/' + dir, { recursive: true })
await cp('showcase', stage, { recursive: true })
await cp('luma-ui/site-dist', stage + '/ui', {
  recursive: true,
  filter: (path) => !/[\\/]downloads$/.test(path),
})
await copyFile('luma-ui/src/mark.svg', stage + '/images/mark.svg')
for (const key of ['ui', 'layouts', 'todo'])
  await copyFile('docs/images/' + key + '.webp', stage + '/images/' + key + '.webp')
const manifest = JSON.parse(await readFile('luma-ui/package.json', 'utf8'))
for (const file of [
  'luma-assets.zip',
  'luma-design-kit.zip',
  'luma-ui-' + manifest.version + '.tgz',
  'NOTICES.txt',
  'LICENSE.txt',
]) {
  await copyFile(packages + file, assets + file)
}
for (const file of ['Luma-Todo.zip', 'Luma-Todo-Classic.zip'])
  await copyFile(source.todo + file, assets + file)
if (withBook) {
  for (const file of ['Luma-UI.pdf', 'Luma-UI.zip']) await copyFile(source.ui + file, assets + file)
}
await mkdir(stage + '/ui/downloads', { recursive: true })
for (const name of await readdir(assets)) {
  if (name.startsWith('luma-') || name.startsWith('Luma-UI.') || name.endsWith('.txt')) {
    if (name.endsWith('.html')) continue
    await copyFile(assets + name, stage + '/ui/downloads/' + name)
  }
}
const uiPath = stage + '/ui/index.html'
const uiPage = await readFile(uiPath, 'utf8')
if (withBook) assert.match(uiPage, /data-luma-release="/)
else await writeFile(uiPath, uiPage.replace(/ data-luma-release="[^"]*"/, ''))
await writeFile(stage + '/.nojekyll', '')
for (const [key, file] of Object.entries(entry)) {
  await copyFile(source[key] + file, assets + file)
  if (key === 'ui') continue
  let html = await readFile(assets + file, 'utf8')
  if (key === 'todo' || key === 'classic') {
    const hosted = html.replace(
      /window\.__HOME__="https:\/\/github.com\/[^"]+\/"/,
      'window.__HOME__=new URL("../downloads/",location.href).href',
    )
    assert.notEqual(hosted, html, 'Todo download location not found')
    html = hosted
  }
  await writeFile(stage + '/' + key + '/index.html', html)
}
let launch = await readFile(stage + '/index.html', 'utf8')
const archive = {
  'gallery.css': await readFile(stage + '/gallery.css'),
  ...(await collect(stage + '/images', 'images/')),
}
for (const [key, name] of Object.entries(entry)) {
  archive[name] = await readFile(assets + name)
  launch = launch.replace('href="' + key + '/"', 'href="' + name + '"')
}
for (const file of ['NOTICES.txt', 'LICENSE.txt', 'Luma-Todo.zip', 'Luma-Todo-Classic.zip']) {
  archive[file] = await readFile(assets + file)
  launch = launch.replace('href="downloads/' + file + '"', 'href="' + file + '"')
}
if (withBook) archive['Luma-UI.pdf'] = await readFile(assets + 'Luma-UI.pdf')
archive['index.html'] = launch
  .replace('href="downloads/Luma-Design.zip"', 'href="Luma-Todo.zip"')
  .replace('下载合集', '协作包')
archive['打开说明.txt'] =
  [
    'Luma Design',
    '',
    '完整解压后，用现代浏览器打开 index.html 选择界面。也可单独打开以下任一 HTML 文件。',
    '',
    'Luma-UI.html    组件库，可从「下载」导出 React 安装包、SVG、设计令牌和演示素材。',
    'Luma-Layouts.html    多端布局，可并排测试手机、折叠屏和平板。',
    'Luma-Todo.html    商务版，内置示例和浏览器个人清单。',
    'Luma-Todo-Classic.html    经典版，保留原版协作任务视图。',
    '',
    '示例不会预订、消费或发送消息。直接打开 HTML 即可试用，无需登录。浏览器存储的可用性受隐私设置和本地文件路径影响。',
    '如需连接助手，在独立文件夹里解压 Luma-Todo.zip 或 Luma-Todo-Classic.zip，按其中的「开始使用.txt」启动本机服务。',
    '界面内指向 GitHub 的下载和源码链接需要联网。依赖与字体授权见 NOTICES.txt，代码许可见 LICENSE.txt。',
    '',
    'https://github.com/SteveLaiTVT/ui-design',
  ].join('\n') + '\n'
await saveZip(assets + 'Luma-Design.zip', archive)
const sums = []
for (const file of (await readdir(assets)).sort()) {
  const data = await readFile(assets + file)
  sums.push(createHash('sha256').update(data).digest('hex') + '  ' + file)
}
await writeFile(assets + 'SHA256SUMS.txt', sums.join('\n') + '\n')
await rm('dist', { recursive: true, force: true })
await rename(stage, 'dist')
console.log('Luma Design · dist/index.html · ' + sums.length + ' downloads')
