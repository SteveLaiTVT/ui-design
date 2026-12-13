import {installed} from '../scripts/installed.mjs'
import { execFileSync } from 'node:child_process'
import { mkdtemp, writeFile, rm, copyFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const source = [
  "import { Button, LumaProvider, Surface, Slider, TabBar, DatePicker } from '@luma-design/ui'",
  "import '@luma-design/ui/styles.css'",
  'export function Example() {',
  " return <LumaProvider mode='system' seed='#6090fa'>",
  "   <Surface material='liquid' refraction={12}>",
  "    <Button size='lg' variant='tonal'>添加</Button>",
  "    <Slider label='音量' step={2} defaultValue={22}/>",
  "    <DatePicker aria-label='日期' defaultValue='2028-02-29'/>",
  "    <TabBar options={[{value:'home',label:'首页',icon:<i/>}]} defaultValue='home'/>",
  '   </Surface>',
  ' </LumaProvider>',
  '}',
].join('\n')
const check = [
  "import * as ui from '@luma-design/ui'",
  "import {createElement as h,version} from 'react'",
  "import {renderToString} from 'react-dom/server'",
  "import {readFileSync} from 'node:fs'",
  "import assert from 'node:assert/strict'",
  "const tokens=JSON.parse(readFileSync(new URL(import.meta.resolve('@luma-design/ui/tokens.json'))))",
  'assert.equal(tokens.light.seed,ui.defaultSeed)',
  "const css=readFileSync(new URL(import.meta.resolve('@luma-design/ui/styles.css')),'utf8')",
  "assert(css.includes('.lu-btn'))",
  "assert(!css.startsWith(':root {\\n  color-scheme'))",
  "const html=renderToString(h(ui.LumaProvider,{mode:'dark'},",
  " h(ui.Button,{variant:'liquid'},'Glass'),",
  " h(ui.Carousel,{slides:[{src:'a.webp',alt:'A'},{src:'b.webp',alt:'B'}]}),",
  " h(ui.Accordion,{items:[{value:'a',title:'One',content:'Panel'}]}),",
  " h(ui.Slider,{label:'Test',defaultValue:12}),",
  " h(ui.DatePicker,{'aria-label':'日历'})))",
  'assert(html.includes(\'inert=""\'))',
  'assert(html.includes(\'data-color-mode="dark"\'))',
  "console.log('React '+version+' · TypeScript, CSS, tokens and server rendering OK')",
].join('\n')

for (const [version, types] of [
  ['18.2.0', '18'],
  ['19.3.1', '19'],
]) {
  const cwd = await mkdtemp(join(tmpdir(), 'luma-consumer-'))
  try {
    await copyFile('public/downloads/luma-ui-1.0.0.tgz', join(cwd, 'luma-ui-1.0.0.tgz'))
    await writeFile(
      join(cwd, 'package.json'),
      JSON.stringify({ name: 'luma-consumer', type: 'module', private: true }),
    )
    await writeFile(join(cwd, 'demo.tsx'), source)
    await writeFile(join(cwd, 'check.mjs'), check)
    const install = [
      'install',
      './luma-ui-1.0.0.tgz',
      'react@' + version,
      'react-dom@' + version,
      '@types/react@' + types,
      '@types/react-dom@' + types,
      '--no-audit',
      '--ignore-scripts',
      '--no-fund',
      '--prefer-offline',
    ]
    const npm = process.env.npm_execpath
    if (npm) execFileSync(process.execPath, [npm, ...install], { cwd, stdio: 'inherit', timeout: 180000 })
    else execFileSync('npm', install, { cwd, stdio: 'inherit', timeout: 180000 })
    execFileSync(
      process.execPath,
      [
        installed('typescript/bin/tsc'),
        '--noEmit',
        '--strict',
        '--jsx',
        'react-jsx',
        '--module',
        'NodeNext',
        '--target',
        'ES2022',
        'demo.tsx',
      ],
      { cwd, stdio: 'inherit' },
    )
    const log = execFileSync(process.execPath, ['check.mjs'], {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    assert(log.includes('React ' + version))
    console.log(log.trim())
    if (process.env.LUMA_CONSUMER_BROWSER === '1') {
      const { checkInstalled } = await import('./installed.mjs')
      await checkInstalled(cwd, version)
    }
  } finally {
    await rm(cwd, { force: true, recursive: true })
  }
}
