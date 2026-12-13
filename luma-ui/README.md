# Luma UI

一套针对手机与桌面消费产品的 React + TypeScript 组件库。默认语言为简体中文，示例围绕旅行、音乐和购物。组件实现与展示站分开构建，实际应用可以只安装组件包。

## 开始体验

[在线打开组件库](https://stevelaitvt.github.io/ui-design/ui/) · [下载完整组件包](https://github.com/SteveLaiTVT/ui-design/releases/latest/download/Luma-UI.zip) · [13 页设计手册](https://github.com/SteveLaiTVT/ui-design/releases/latest/download/Luma-UI.pdf) · [可编辑设计资源](https://github.com/SteveLaiTVT/ui-design/releases/latest/download/luma-design-kit.zip)

- 直接用现代浏览器打开交付包中的 **Luma-UI.html**。图片、字体、演示音乐和下载资源已内嵌，无需启动开发服务器。
- 在「组件库」里点击卡片标题调整属性，支持查看代码、比较单一维度的全部选项、下载 TSX 和分享带配置的地址。按 Ctrl / Cmd + K 或斜杠键可搜索，Esc 逐层关闭弹层。
- 在组件详情里打开「设计稿」，按状态、尺寸等条件选择精选变体。可切换明暗、保留或移除示例底图、复制 SVG 源码、下载单件图形。单独的设计稿使用预制文字和图层，随主题配色更新。交互示例中可调的属性更多。
- 在「主题设置」粘贴 HEX 或拖入本地图片，选择提取的颜色，调整外观、圆角、对比度、透明度与动态效果。主题偏好和布局保存在当前浏览器，原图仅在本地解码。
- 更换主题后打开「下载」，可生成带当前主题的设计包。包含浅色和深色的 SVG、Figma 本地脚本、色阶与令牌。两个外观共用同样的 320 组属性组合。
- 「设计基础」中的条纹底图可直观观察玻璃折射。在「场景示例」里可以搜索地点、保存行程、播放音乐、切换规格、加购与模拟结算。各场景会在离开后重置，交易和行程均不会提交到任何服务。

## 安装

使用 React 18.2 或 19 的 ESM 工程。将 luma-ui-1.0.0.tgz 放到项目 package.json 旁边。交付的是本地安装包。

~~~sh
npm install ./luma-ui-1.0.0.tgz
~~~

示例代码直接导入 Lucide 图标。复制这些示例时，也可以在应用中直接声明该依赖。

~~~sh
npm install lucide-react@^0.577.0
~~~

安装依赖需要可用的 npm 源或本地缓存。展示站和设计文件不依赖在线接口。

~~~tsx
import { useState } from 'react'
import { LumaProvider, ToastProvider, Button, Switch, Stack, useToast } from '@luma-design/ui'
import '@luma-design/ui/styles.css'

function Preferences() {
  const [enabled, setEnabled] = useState(true)
  const { toast } = useToast()
  return (
    <Stack gap={4} align="flex-start">
      <Switch label="出发提醒" checked={enabled} onCheckedChange={setEnabled} />
      <Button variant="solid" onClick={() => toast(enabled ? '已开启提醒' : '已关闭提醒')}>
        保存
      </Button>
    </Stack>
  )
}

export default function App() {
  return (
    <LumaProvider seed="#7055ff" mode="system">
      <ToastProvider><Preferences /></ToastProvider>
    </LumaProvider>
  )
}
~~~

入口引入一次 styles.css。LumaProvider 会渲染一个 div，并给该子树设置主题。弹层和提示会通过上下文继承配色。无提供器时使用默认浅色变量。使用 React Server Components 的应用，应把包含交互的示例放在客户端入口。可在服务端直接使用 createTheme、themeCSS 和 designTokens。

## 组件索引

| 分组 | 组件 |
| --- | --- |
| 基础 | Button、Avatar、Tag、Badge、Surface |
| 输入与选择 | ControlPanel、Input、Chip、Rating、Switch、Slider、Checkbox、RadioGroup、Stepper、SearchBar、PinInput、Select、Textarea、Calendar、DatePicker |
| 导航 | TabBar、Segmented、Tabs、TopBar、Menu、Pagination |
| 信息展示 | ImageCard、ProductCard、ListItem、Accordion、ProfileCard |
| 反馈 | Progress、Alert、Toast、Dialog、Sheet、Popover、EmptyState、Skeleton、Tooltip |
| 媒体 | MusicPlayer、Carousel |

另有 IconButton、Spinner、AvatarGroup、Text、Stack、ThemeContainer、DialogClose、PopoverClose。展示站采用 42 个组件主题分组，Toast 可单独使用，也可用 ToastProvider 和 useToast 管理提示队列。API、事件和类型以包内的 TypeScript 声明为准。

- 单选、输入和数值组件支持 value / defaultValue / onValueChange。开关类组件使用 checked / defaultChecked / onCheckedChange。受控时需要由父组件写回新值。
- Dialog、Sheet、Popover、Menu 使用 open / defaultOpen / onOpenChange。trigger 应能接收 ref 和原生事件，建议使用 Button 或 IconButton。
- Calendar 和 DatePicker 接受本地 YYYY-MM-DD 日期。min、max 包含当日，disabledDate 可禁用指定日期。初始浏览月份可传入 YYYY-MM 格式的 defaultMonth。确认日期会触发 onSelectDate，日期发生变化时会同时触发 onValueChange。方向键移动日期，Home 和 End 到周首、周末，PageUp 和 PageDown 切换月份。
- MusicPlayer 接受 tracks 数组。每项有 src、title、artist，可选 cover 与 duration 秒数。控制条使用真实的 HTMLAudioElement。演示素材压缩包中的 luma 目录应放到应用的 public 目录。
- 图片型内容提供 alt。纯图标按钮提供 aria-label。对价格、错误、隐私选项等关键内容，应给出文字，保留明确的焦点与错误反馈。

## 主题、玻璃与令牌

~~~tsx
import { Surface, colorsFromImage, createTheme, designTokens, themeCSS, tokenDocument } from '@luma-design/ui'
import type { CSSProperties } from 'react'

export async function fromFile(file: File) {
  const [seed] = await colorsFromImage(file)
  return {
    theme: createTheme({ seed, mode: 'dark' }),
    css: themeCSS({ seed }, '.my-app'),
    tokens: designTokens({ seed }),
    interchange: tokenDocument({ seed }),
  }
}

export function PlayerPanel() {
  return (
    <Surface material="liquid" tone="dark" refraction={12} radius="xl"
      style={{ '--lu-glass-blur': '12px', '--lu-glass-fill': '58%', padding: 24 } as CSSProperties}>
      随身听
    </Surface>
  )
}
~~~

| 属性 | 用途 |
| --- | --- |
| seed | 接受三位或六位 HEX。默认 #7055ff。HCT 模型根据种子色生成主色、辅助色、点缀色和两组中性色 |
| mode | 提供器支持 light、dark、system。createTheme 接受已确定的 light 或 dark |
| radius | compact、regular、rounded 三档。胶囊和正圆保留形状 |
| contrast | standard 或 high。提高主体文字和边界对比度 |
| transparency | auto 或 reduced。降低透明度时使用实底 |
| motion | auto 或 reduced。也遵循操作系统的减少动态效果偏好 |

六种 Surface 材质由 solid、soft、outline、elevated、frosted、liquid 表示。正文和需要精确核对的数据优先使用实底。位于照片上方的短时控件适合磨砂或液态玻璃。折射范围为 0–32 像素，普通 Surface 默认关闭，按需开启。支持 SVG 背景滤镜的浏览器使用圆角距离场生成位移图。其余浏览器以模糊或实底回退。透明表面的实际对比度需要结合背景复核。

colorsFromImage 在浏览器中缩放样本，忽略透明像素后量化并为候选色排序。远程图片地址需要相应的跨域权限。原始像素也可交给 extractSeeds 处理。contrastRatio 计算两种实色之间的 WCAG 相对亮度对比度。

designTokens 包含两套语义色、五组 HCT 色阶、间距、字阶、圆角、动效与材质参数。tokenDocument 提供按 DTCG 格式组织的基础令牌。默认 JSON 在 @luma-design/ui/tokens.json 与 @luma-design/ui/luma.tokens.json。

## 使用设计资源

在解压后的设计资源目录打开 index.html，或直接编辑 SVG 文件。浅色和深色各一张总览、42 份分组图与三个 375 × 812 的整屏模板。在「场景示例」点击「模板」，即可直接下载当前配色的独立 SVG。模板使用固定示例数据，不含编辑中的购物袋、行程或播放状态。使用 Figma 桌面端时，可选用 Figma/manifest.json 创建本地组件集。脚本读取内嵌图层，创建新页面、变体、变量和文字样式。它不访问网络，每次运行都会新建一套资源。请先查看设计资源包内的 README.md。

本地脚本已经过官方类型声明检查与模拟宿主结构检查，未在真实 Figma 账户下执行。字体、变量模式支持与玻璃效果会因宿主差异而变化。SVG 适用于静态编辑，实际交互、动态取色、背景折射与动效请查看网页。

## 源码开发

这份指南中的命令在 `luma-ui` 目录内运行。从合集仓库开发时，先在根目录运行 `npm ci`，再进入 `luma-ui` 执行具体命令。独立源码包可使用下面的完整流程。

源码使用 Node.js 24 和 npm 11。包管理器的锁文件已包含。源码压缩包附带 scripts/design/fixtures.generated.json 图层快照。首次运行 npm run build 时会自动从快照还原设计资源，无需安装浏览器。更改组件外观后，用 npm run build:lib 和 npm run build:kit 重新采集快照。

~~~sh
npm ci
npm run build
npm run dev
~~~

开发入口在 http://127.0.0.1:3000/ 。生产站点输出到 site-dist。部署静态文件时保留 downloads 与 assets 相对目录。可用 npm run preview 在本机检查生产站点。开发和预览进程使用同一端口，应当分开启动。

| 命令 | 结果 |
| --- | --- |
| npm run typecheck | 组件、展示站、图层采集与本地导入脚本的类型检查 |
| npm run build:lib | 生成 dist 下的 ESM、类型声明、CSS、默认令牌和许可文件 |
| npm run build:kit | 从已构建的组件包和真实渲染重新采集并输出设计资源 |
| npm run downloads | 将当前组件包与素材打包到 public/downloads |
| npm run build:offline | 在 release 下生成完整的单文件 HTML |
| npm run build:book | 使用已构建的展示站与设计资源生成 13 页 PDF，需要 Chromium 与可用的中文字体 |
| npm run test:release | 检查交付包的结构、完整性与下载文件的校验值 |
| npm run release | 重新构建与打包全部交付内容，结果见 release 和 site-dist/downloads |
| npm test | 对已构建的包运行主题、色彩、边界值和服务端渲染测试 |
| npm run test:snippets | 生成每个选项的独立 TSX 示例并编译 |
| npm run test:design | 验证 SVG、属性组合和模拟插件宿主 |
| npm run test:consumer | 在临时应用中分别安装 React 18 和 19 及本地组件包，需要 npm 源或缓存 |
| npm run test:artwork | 解码全部单件矢量图，测试明暗、底图、下载、复制与焦点恢复 |
| npm run test:ui | 针对正在运行的站点检查交互、响应式布局、变体页和自动无障碍规则 |
| npm run test:offline | 在拦截外部请求的浏览器中检查单文件版 |

重建设计资源和浏览器测试需要 Chromium 及可用的中文字体。检测顺序为 LUMA_BROWSER 环境变量、/usr/bin/chromium、Playwright 内置浏览器。必要时执行 npx playwright install chromium。站点测试地址可用 LUMA_URL 指定。自动化检查不能代替真机、读屏和实际业务内容下的复核。

## 文件结构与许可

src/lib 为组件和主题系统，src/site 为展示站，src/art 为内置素材。scripts/design 负责采集、SVG 和 Figma 本地脚本。演示音频已随源码提供，可选用 Python、NumPy、SciPy 和 FFmpeg 重新渲染 scripts/render-audio.py。

组件代码使用 MIT 许可。字体、图标、Material Color Utilities 和其他依赖遵循各自的许可，见 LICENSE、THIRD_PARTY.md 与 dist/NOTICES.txt。
