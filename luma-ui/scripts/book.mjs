import { installed } from './installed.mjs'
import { preview } from 'vite'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { unzipSync } from 'fflate'
import { getBrowser } from '../tests/browser-utils.mjs'
import { createTheme, createPalettes, extractSeeds, contrastRatio, designTokens } from '../dist/index.js'
import { components } from '../src/site/catalog.ts'
import assert from 'node:assert/strict'
import sharp from 'sharp'

const groups = [
  [
    '基础与标记',
    '按钮表达动作，标签解释状态，徽标提示更新。能操作的标签要有明确的选中反馈。',
    ['Button', 'Chip', 'Tag', 'Avatar', 'Badge', 'Surface'],
  ],
  [
    '表单输入',
    '标签说明输入内容，提示就近解释错误。搜索兼容中文输入法，验证码保留单个原生输入框。',
    ['Input', 'SearchBar', 'Textarea', 'PinInput', 'Select', 'DatePicker'],
  ],
  [
    '状态与选择',
    '即时设置使用开关，多项选择使用复选框。离散数值适合步进器，连续调整适合滑块。',
    ['Switch', 'Checkbox', 'RadioGroup', 'Slider', 'Stepper', 'Rating'],
    true,
  ],
  [
    '导航与视图',
    '底部导航切换主要目的地，分段控件切换同一区域的内容。日历支持键盘跨周、跨月移动。',
    ['TabBar', 'TopBar', 'Tabs', 'Segmented', 'Pagination', 'Calendar'],
  ],
  [
    '消费内容',
    '把高频操作放在内容附近。卡片组合图片、标题和操作，媒体控件按需叠加玻璃表面。',
    ['ImageCard', 'ProductCard', 'ProfileCard', 'Carousel', 'MusicPlayer', 'ControlPanel'],
  ],
  [
    '提示与反馈',
    '重要信息在原处保留，轻提示用于短暂反馈。空状态提供下一步，骨架屏预留内容位置。',
    ['Alert', 'Toast', 'Progress', 'EmptyState', 'Skeleton', 'Tooltip'],
    true,
  ],
  [
    '面板与列表',
    '用对话框确认重要选择，用抽屉完成分享。局部偏好在触发点附近修改，列表保留上下文。',
    ['Dialog', 'Sheet', 'Menu', 'Popover', 'Accordion', 'ListItem'],
  ],
]
const all = groups.flatMap((g) => g[2])
assert.deepEqual(all.toSorted(), components.map((c) => c.id).toSorted())

const work = '.work/book'
await mkdir(work, { recursive: true })
await mkdir('release', { recursive: true })
const cache = process.env.LUMA_BOOK_CACHE === '1'
const server = await preview({
  configFile: false,
  logLevel: 'error',
  base: './',
  build: { outDir: 'site-dist' },
  preview: { host: '127.0.0.1', port: 4768, open: false },
})
const browser = await getBrowser()
const encode = (content, mime) => 'data:' + mime + ';base64,' + Buffer.from(content).toString('base64')
const disk = async (p, mime = 'image/webp') => encode(await readFile(p), mime)
const logo = await disk('src/mark.svg', 'image/svg+xml')
const mark = '<img class="mark" src="' + logo + '" alt="">'
const meta = ['旅行探索', '音乐播放', '商品详情']
const shots = {}
const path = server.resolvedUrls.local[0]
async function capture() {
  const p = await browser.newPage({
    viewport: { width: 1440, height: 1090 },
    deviceScaleFactor: 2,
    locale: 'zh-CN',
    reducedMotion: 'reduce',
  })
  const go = async (route) => {
    await p.goto(path + route, { waitUntil: 'load' })
    await p.locator('main').waitFor()
    await p.evaluate(async () => {
      await document.fonts.ready
      await Promise.all([...document.images].map((img) => img.decode()))
    })
    await p.waitForTimeout(140)
  }
  async function snap(key, target) {
    const file = work + '/' + key + '.jpg'
    if (!cache || !existsSync(file)) {
      const bytes = await target.screenshot({ type: 'jpeg', quality: 92, animations: 'disabled' })
      await writeFile(file, bytes)
    }
    shots[key] = await disk(file, 'image/jpeg')
  }
  await go('')
  await p.addStyleTag({
    content:
      '.navbar{position:relative!important}.demo-card{height:308px!important;min-height:308px!important}.demo-card .demo-open{display:none}.demo-card h2 button{pointer-events:none}',
  })
  await p.mouse.move(1, 1)
  for (const night of [false, true]) {
    if (night) {
      await p.locator('.mode-toggle').click()
      await p.locator('.app[data-color-mode=dark]').waitFor()
    }
    for (const [, , list, dark] of groups.filter((g) => !!g[3] === night)) {
      for (const id of list) await snap(id, p.locator('article[data-sample="' + id + '"]'))
      console.log('Book cards', dark ? 'dark' : 'light', list.join(' '))
    }
  }
  await p.locator('.mode-toggle').click()
  await go('#/scenes')
  await p.addStyleTag({ content: '.navbar{position:relative!important}' })
  for (let i = 0; i < 3; i++) await snap('scene' + i, p.locator('.device').nth(i))
  await go('#/foundations')
  await p.getByRole('button', { name: '表面材质', exact: true }).click()
  await p.addStyleTag({ content: '.navbar{position:relative!important}' })
  for (let i = 0; i < 6; i++) await snap('surface' + i, p.locator('.surface-specimen').nth(i))
  await go('')
  await p.addStyleTag({
    content:
      '.navbar{position:relative!important}.showcase-grid{display:block!important}.demo-card:not([data-sample=MusicPlayer]),.demo-card>header{display:none!important}.showcase-grid .demo-card[data-sample=MusicPlayer]{width:650px!important;height:890px!important;border-radius:0!important;box-shadow:none!important}.demo-card[data-sample=MusicPlayer] .demo-stage{padding:0!important;display:flex;align-items:center!important}.demo-card[data-sample=MusicPlayer] .demo-fit{max-width:395px!important;transform:scale(1.3)}',
  })
  await p.waitForTimeout(120)
  await snap('cover', p.locator('[data-sample=MusicPlayer]'))
  await p.close()
}
function index(n) {
  return String(n).padStart(2, '0')
}
const pages = []
function page(title, sub, content, dark = false, kind = 'guide') {
  const number = pages.length + 1
  pages.push(
    '<section class="sheet ' +
      (dark ? 'dark ' : '') +
      kind +
      '"><header><div>' +
      mark +
      ' Luma UI</div><span>' +
      (kind === 'catalog' ? '组件索引   /   ' + (dark ? '深色' : '浅色') : '设计手册   /   v1.0.0') +
      '</span></header>' +
      '<h1>' +
      title +
      '</h1><p class="subtitle">' +
      sub +
      '</p>' +
      content +
      '<footer><span>Luma UI　 ·　 ' +
      title +
      '</span><b>' +
      index(number) +
      '　/　13</b></footer></section>',
  )
}
async function assemble() {
  const theme = createTheme()
  const tokens = designTokens()
  const accents = ['#7055ff', '#347aff', '#12b990', '#ff8d37', '#f05791', '#25272d']
  pages.push(
    '<section class="sheet cover"><aside><div>' +
      mark +
      '<b>1.0.0</b></div><div><h1>Luma UI</h1><h2>消费端界面设计手册</h2><p>动态色彩　/　表面材质　/　组件变体</p></div><div class="cover-count"><div>' +
      accents.map((accent) => '<i style="background:' + accent + '"></i>').join('') +
      '</div><strong>42 组组件　 ·　 320 个精选变体</strong></div></aside><img class="cover-image" src="' +
      shots.cover +
      '"></section>',
  )
  page(
    '三个移动端场景',
    '行程和结算使用实底承载关键信息。播放控制贴近封面，曲目与背景色一起变化。',
    '<div class="phones">' +
      meta
        .map(
          (title, i) =>
            '<figure><img src="' +
            shots['scene' + i] +
            '"><figcaption>' +
            title +
            '</figcaption></figure>',
        )
        .join('') +
      '</div>',
  )
  const photos = []
  for (const [key, name] of [
    ['lake', '暮光湖畔'],
    ['cosmos', '橙色花海'],
    ['cove', '蔚蓝海湾'],
  ]) {
    const file = 'src/art/' + key + '.webp'
    const raw = await sharp(file).resize(96, 96, { fit: 'fill' }).ensureAlpha().raw().toBuffer()
    const [seed] = extractSeeds(raw)
    const pair = createTheme({ seed }).colors
    photos.push(
      '<div class="color-sample"><img src="' +
        encode(
          await sharp(file).jpeg({ quality: 94, mozjpeg: true, chromaSubsampling: '4:4:4' }).toBuffer(),
          'image/jpeg',
        ) +
        '"><div><strong>' +
        name +
        '</strong><small>' +
        seed.toUpperCase() +
        '</small></div><div class="color-strip">' +
        [seed, pair.primary, pair.secondary, pair.tertiary, pair['primary-soft']]
          .map((c) => '<i style="background:' + c + '"></i>')
          .join('') +
        '</div></div>',
    )
  }
  let ramps = ''
  for (const [i, palette] of Object.values(createPalettes()).entries()) {
    ramps +=
      '<div><span>' +
      ['主色', '辅助色', '点缀色', '中性色', '中性变体'][i] +
      '</span><div>' +
      Object.entries(palette)
        .map(
          ([tone, hex]) =>
            '<i style="background:' +
            hex +
            ';color:' +
            (contrastRatio(hex, '#fff') >= 4.5 ? '#fff' : '#111') +
            '">' +
            tone +
            '</i>',
        )
        .join('') +
      '</div></div>'
  }
  page(
    '从照片到主题色',
    '在本地提取种子色，通过 HCT 模型生成色阶。主操作和正文分别选用可读的前景与底色。',
    '<div class="three photos">' +
      photos.join('') +
      '</div><div class="ramp-title"><b>五组色调阶梯</b><span>默认种子色　' +
      theme.seed.toUpperCase() +
      '</span></div><div class="ramp">' +
      ramps +
      '</div>',
  )
  const mats = [
    ['实底', 'Solid', '连续阅读和核对金额时，实底能隔开背景纹理。'],
    ['柔和', 'Soft', '用轻微的明度差区分输入区、分组和次要动作。'],
    ['描边', 'Outline', '背景色相同时，用一条细边界分开相邻内容。'],
    ['悬浮', 'Elevated', '菜单和弹层通过阴影标明与下层内容的关系。'],
    ['磨砂', 'Frosted', '在滚动内容上方放置导航时，增加底色不透明度。'],
    ['液态', 'Liquid', '用于短时控制。边缘折射可调，正文区域保持清晰。'],
  ]
  page(
    '六种表面材质',
    '透明表面需要结合实际背景复核文字对比度。开启降低透明度后，玻璃控件会切换为实底。',
    '<div class="three materials">' +
      mats
        .map(
          ([title, en, copy], i) =>
            '<article><img src="' +
            shots['surface' + i] +
            '"><div><strong>' +
            title +
            '<small>' +
            en +
            '</small></strong><p>' +
            copy +
            '</p></div></article>',
        )
        .join('') +
      '</div>',
  )
  const titles = [
    '留住每一次心动',
    '周末出行计划',
    '山间的音乐会',
    '收藏夹',
    '傍晚骑车到湖边，等日落染红云层。',
    '加入行程',
    '3 分钟前 · 瑞士',
  ]
  const typeRows = Object.entries(tokens.typography)
    .map(([key, value], i) => {
      return (
        '<div class="type-row"><small>' +
        key +
        '</small><span style="font-size:' +
        value.size * 1.3 +
        'px;font-weight:' +
        value.weight +
        ';letter-spacing:' +
        value.tracking +
        'em">' +
        titles[i] +
        '</span><small>' +
        value.size +
        ' / ' +
        value.line +
        '</small></div>'
      )
    })
    .join('')
  const radii = Object.entries(tokens.radius)
    .map(([name, r]) => '<div><i style="border-radius:' + r + 'px"></i>' + name + ' · ' + r + '</div>')
    .join('')
  page(
    '排版、圆角与动效',
    '字号与行高成对使用。间距以 4 px 为基础，连续操作使用短反馈，容器与指示器采用更舒缓的过渡。',
    '<div class="scales"><article><h2>文字层级 <small>字号 / 行高　px</small></h2>' +
      typeRows +
      '</article><aside><article><h2>标准圆角 <small>px</small></h2><div class="radii">' +
      radii +
      '</div></article><article><h2>常用间距 <small>px</small></h2><div class="spaces">' +
      [4, 8, 12, 16, 20, 24, 32, 40]
        .map((n) => '<span><i style="height:' + n * 2 + 'px"></i>' + n + '</span>')
        .join('') +
      '</div></article><article class="motion"><h2>交互反馈</h2><div><b>160 ms</b>按压、状态和颜色变化</div><div><b>280 ms</b>面板、弹层和指示器移动</div><p>系统偏好减少动态效果时，直接呈现结果。</p></article></aside></div>',
  )
  const zip = unzipSync(await readFile('public/downloads/luma-design-kit.zip'), {
    filter: (f) => f.name === 'SVG/01-Button.svg' || f.name === 'variants.json',
  })
  const props = JSON.parse(Buffer.from(zip['variants.json']).toString())[0].variants
  const src = encode(zip['SVG/01-Button.svg'], 'image/svg+xml')
  const markup = Buffer.from(zip['SVG/01-Button.svg']).toString()
  const boardWidth = Number(markup.match(/width="(\d+)"/)[1])
  const cells = Array.from(
    markup.matchAll(
      /<g aria-label="[^"]+"><rect x="(\d+)" y="(\d+)" width="(\d+)" height="(\d+)" rx="19"/g,
    ),
    (r) => r.slice(1).map(Number),
  )
  assert.equal(cells.length, props.length)
  const states = ['默认', '加载中', '禁用']
  const header = ['', '实色', '柔和', '描边', '文字', '悬浮', '液态']
    .map((title) => '<b>' + title + '</b>')
    .join('')
  const rows = ['default', 'loading', 'disabled']
    .map((state, i) => {
      return (
        '<b>' +
        states[i] +
        '</b>' +
        props
          .map((p, j) => {
            if (p.size !== 'md' || p.state !== state) return ''
            const [x, y, w, h] = cells[j]
            return (
              '<div><img src="' +
              src +
              '" style="width:' +
              boardWidth +
              'px;left:calc(50% - ' +
              (x + w / 2) +
              'px);top:calc(50% - ' +
              (y + (h - 33) / 2) +
              'px)"></div>'
            )
          })
          .join('')
      )
    })
    .join('')
  const notes = [
    ['主操作', '优先使用实色，同一决策区只突出一个主要动作。'],
    ['提交中', '用加载状态阻止重复点击，保留文字，避免宽度跳动。'],
    ['暂不可用', '禁用时说明原因。只有在操作可以恢复时才使用。'],
  ]
  page(
    '按钮变体与状态',
    '同一种动作可以随层级、空间和状态变化。下图固定为中号，展示六种样式在三种状态下的差别。',
    '<div class="button-chart">' +
      header +
      rows +
      '</div><div class="three notes">' +
      notes
        .map(([name, copy]) => '<article><h2>' + name + '</h2><p>' + copy + '</p></article>')
        .join('') +
      '</div><div class="sizes"><strong>按钮高度</strong><span>小号　34 px</span><span>中号　42 px</span><span>大号　50 px</span></div>',
  )
  for (const [title, description, ids, dark] of groups) {
    page(
      title,
      description,
      '<div class="three catalog-grid">' +
        ids.map((id) => '<img alt="' + id + '" src="' + shots[id] + '">').join('') +
        '</div>',
      !!dark,
      'catalog',
    )
  }
  assert.equal(pages.length, 13)
  const font = await disk(
    installed('@fontsource-variable/inter/files/inter-latin-wght-normal.woff2'),
    'font/woff2',
  )
  const display = await disk(
    installed('@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2'),
    'font/woff2',
  )
  const faces =
    '@font-face{font-family:Inter;src:url(' +
    font +
    ');font-weight:100 900}@font-face{font-family:Manrope;src:url(' +
    display +
    ');font-weight:200 800}'
  return (
    '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>Luma UI · 消费端界面设计手册</title><style>' +
    faces +
    (await readFile('scripts/book.css', 'utf8')) +
    '</style></head><body>' +
    pages.join('') +
    '</body></html>'
  )
}
try {
  await capture()
  const html = await assemble()
  const print = await browser.newPage({ viewport: { width: 1440, height: 1024 }, locale: 'zh-CN' })
  await print.setContent(html, { waitUntil: 'load', timeout: 60000 })
  await print.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.images].map((n) => n.decode()))
  })
  const overflow = await print.evaluate(() =>
    [...document.querySelectorAll('.sheet')]
      .map((section, i) => {
        const bounds = section.getBoundingClientRect()
        const bottom = Math.max(
          ...Array.from(section.children)
            .filter((c) => !['HEADER', 'FOOTER'].includes(c.tagName))
            .map((c) => c.getBoundingClientRect().bottom),
        )
        return [i + 1, Math.round(bottom - bounds.top), section.scrollWidth]
      })
      .filter(([i, y, width]) => y > (i === 1 ? 1024 : 955) || width > 1440),
  )
  if (overflow.length) throw new Error('Book content overflow: ' + JSON.stringify(overflow))
  await print.pdf({
    path: 'release/Luma-UI.pdf',
    printBackground: true,
    preferCSSPageSize: true,
    tagged: true,
    outline: true,
    timeout: 90000,
  })
  console.log('Luma-UI.pdf ·', pages.length, 'pages')
} finally {
  await browser.close()
  await server.close()
}
