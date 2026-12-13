import { useState } from 'react'
import { ArrowUpRight, Check, Download, Package, Plus } from 'lucide-react'
import { Accordion, Button, Segmented, Tag, useLuma } from '../lib'
import { CodeBlock } from './Code'
import { artPath, openComponent } from './utils'
import { faq } from './Samples'

export function Guide({ download }: { download: () => void }) {
  const [pm, choose] = useState<'npm' | 'pnpm' | 'yarn'>('npm')
  const [added, set] = useState(false)
  const theme = useLuma()
  const install =
    pm + (pm === 'npm' ? ' install ' : ' add ') + './luma-ui-1.0.0.tgz lucide-react@^0.577.0'
  const basic = [
    'import { useState } from "react"',
    'import { Plus, Check } from "lucide-react"',
    'import { LumaProvider, Button } from "@luma-design/ui"',
    'import "@luma-design/ui/styles.css"',
    '',
    'export default function App() {',
    '  const [added, setAdded] = useState(false)',
    '  return (',
    '    <LumaProvider seed="' + theme.seed + '" mode="' + theme.mode + '" radius="' + theme.radius + '"',
    '      contrast="' +
      theme.contrast +
      '" motion="' +
      theme.motion +
      '" transparency="' +
      theme.transparency +
      '">',
    '      <Button leading={added ? <Check /> : <Plus />}',
    '        onClick={() => setAdded(!added)}>',
    '        {added ? "已添加" : "添加"}',
    '      </Button>',
    '    </LumaProvider>',
    '  )',
    '}',
  ].join('\n')
  const sample = [
    'import { colorsFromImage, createTheme, themeCSS } from "@luma-design/ui"',
    '',
    'export async function themeFromFile(file: File) {',
    '  const [seed] = await colorsFromImage(file)',
    '  return {',
    '    light: createTheme({ seed, mode: "light" }),',
    '    dark: createTheme({ seed, mode: "dark" }),',
    '    css: themeCSS({ seed }, ".my-app")',
    '  }',
    '}',
  ].join('\n')
  return (
    <main id="content" className="page-wrap subpage guide-page">
      <div className="page-heading">
        <h1>使用指南</h1>
        <Button variant="outline" intent="neutral" leading={<Download />} onClick={download}>
          下载资源
        </Button>
      </div>
      <div className="guide-layout">
        <div className="guide-copy">
          <section className="paper">
            <div className="section-head">
              <h2>安装组件包</h2>
              <Segmented
                aria-label="包管理器"
                value={pm}
                onValueChange={choose}
                size="sm"
                options={
                  ['npm', 'pnpm', 'yarn'].map((value) => ({ value, label: value })) as {
                    value: 'npm' | 'pnpm' | 'yarn'
                    label: string
                  }[]
                }
              />
            </div>
            <p>
              先
              <a className="text-link" href={artPath('luma-ui-1.0.0.tgz')} download="luma-ui-1.0.0.tgz">
                下载本地包
              </a>
              ，把文件放到应用的 package.json 旁，在项目根目录执行命令。示例图标使用 Lucide。
            </p>
            <CodeBlock label="终端" compact code={install} />
          </section>
          <section className="paper">
            <h2>接入第一个组件</h2>
            <p>在应用入口引入一次样式。LumaProvider 负责向子树提供主题，下面的配置与当前界面同步。</p>
            <div className="guide-demo">
              <Button leading={added ? <Check /> : <Plus />} onClick={() => set(!added)}>
                {added ? '已添加' : '添加'}
              </Button>
            </div>
            <CodeBlock code={basic} filename="App.tsx" label="App.tsx" />
          </section>
          <section className="paper">
            <h2>从图片生成主题</h2>
            <p>
              把本地图片文件传给 colorsFromImage，返回结果按适合作为主题色的程度排序。将首个色值传给
              LumaProvider 的 seed 属性，也可以单独导出 CSS 变量。
            </p>
            <CodeBlock code={sample} filename="theme.ts" label="theme.ts" />
          </section>
          <section className="paper">
            <h2>编辑设计资源</h2>
            <p>
              只需一个组件时，在组件详情里打开「设计稿」。选择外观与尺寸，点击「复制 SVG」或「下载
              SVG」。叠放在照片上的玻璃控件可以关闭「示例底图」，保留透明背景。
            </p>
            <p>
              解压
              <a
                className="text-link"
                href={artPath('luma-design-kit.zip')}
                download="luma-design-kit.zip"
              >
                设计资源包
              </a>
              ，打开 index.html 可浏览 42 组组件、320 个精选变体和三个移动模板。每组单独提供
              SVG，包含可编辑的文字、图形和内嵌照片。
            </p>
            <p>
              更换主题色、圆角或辅助功能设置后，打开「下载资源」，选择「用当前主题导出设计包」。浏览器会在本地生成一套明暗
              SVG、变量和令牌。取色用的私人照片不会打包。
            </p>
            <p>
              需要原生变体时，可在 Figma
              桌面端使用包内的开发插件脚本。运行会创建一个新页面、组件集和本地变量，具体步骤见
              README.md。背景折射和跟随指针的高光可以在网页里体验。
            </p>
          </section>
          <section className="paper">
            <h2>常见问题</h2>
            <Accordion
              items={[
                {
                  value: 'path',
                  title: '复制的示例找不到图片或音频怎么办？',
                  content: (
                    <>
                      下载
                      <a
                        className="text-link"
                        href={artPath('luma-assets.zip')}
                        download="luma-assets.zip"
                      >
                        示例素材
                      </a>
                      ，将压缩包中的 luma 文件夹放进应用的 public
                      目录，也可以在示例中替换成自己的资源地址。
                    </>
                  ),
                },
                {
                  value: 'glass',
                  title: '如何保证玻璃材质的可读性？',
                  content:
                    '把文字放在明暗稳定的区域。可用 tone 指定明暗，用 --lu-glass-fill 调整底色不透明度。系统要求降低透明度或浏览器不支持背景模糊时使用实色表面。',
                },
                ...faq,
                {
                  value: 'css',
                  title: '可以不用主题提供器吗？',
                  content:
                    '可以。引入样式文件即可使用默认浅色主题。要让弹层跟随自定义主题，请把组件放在同一个 LumaProvider 内。',
                },
                {
                  value: 'ssr',
                  title: '服务端渲染时要注意什么？',
                  content:
                    '在需要交互的入口使用客户端组件。图片解码和屏幕偏好在浏览器中读取，服务端可以直接用 createTheme 生成配色。',
                },
              ]}
            />
          </section>
        </div>
        <aside className="guide-aside">
          <div className="paper">
            <h2>
              <Package />
              Luma UI
            </h2>
            <div className="version-tags">
              <Tag size="sm">v1.0.0</Tag>
              <Tag size="sm" intent="neutral">
                React 18.2 / 19
              </Tag>
              <Tag size="sm" intent="neutral">
                ESM
              </Tag>
            </div>
            <p>内含 TypeScript 类型声明和独立 CSS。展示网站的字体、图片和音频单独提供。</p>
            <a
              className="package-download"
              download="luma-ui-1.0.0.tgz"
              href={artPath('luma-ui-1.0.0.tgz')}
            >
              <Download />
              下载 React 包
            </a>
          </div>
          <div className="paper guide-links">
            <h3>继续探索</h3>
            <button type="button" onClick={() => openComponent('Button')}>
              调整按钮变体
              <ArrowUpRight />
            </button>
            <a href="#/foundations">
              生成颜色与材质
              <ArrowUpRight />
            </a>
            <a href="#/scenes">
              体验移动端场景
              <ArrowUpRight />
            </a>
          </div>
        </aside>
      </div>
    </main>
  )
}
