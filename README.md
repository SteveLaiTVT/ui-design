<p align="center">
  <img src="luma-ui/src/mark.svg" width="64" alt="Luma">
</p>

<h1 align="center">Luma Design</h1>

<p align="center">
  面向日常使用的三套开源界面，涵盖 React 组件、多端布局和多助手协作清单。
</p>

<p align="center">
  <a href="https://stevelaitvt.github.io/ui-design/"><strong>在线体验</strong></a> ·
  <a href="https://github.com/SteveLaiTVT/ui-design/releases/latest/download/Luma-Design.zip">下载离线合集</a> ·
  <a href="https://github.com/SteveLaiTVT/ui-design/releases/latest/download/Luma-UI.pdf">设计手册</a> ·
  <a href="https://github.com/SteveLaiTVT/ui-design/releases/latest">全部资源</a> ·
  <a href="LICENSE">MIT</a>
</p>

[![Luma UI 组件库中的玻璃播放器、表单和图片卡片](docs/images/ui.webp)](https://stevelaitvt.github.io/ui-design/ui/)

| 在线体验 | 可以试什么 | 文档与源码 |
| --- | --- | --- |
| **[Luma UI](https://stevelaitvt.github.io/ui-design/ui/)** | 从照片提取主题色，调整玻璃材质，切换明暗主题，导出 React 示例与可编辑设计稿 | [组件库](luma-ui/) |
| **[Luma Layouts](https://stevelaitvt.github.io/ui-design/layouts/)** | 改一次组件属性，同时查看手机单列、折叠屏分区和平板侧栏的变化 | [多端布局](luma-layouts/) |
| **[Luma Todo](https://stevelaitvt.github.io/ui-design/todo/)** | 记录个人待办，查看多个助手的任务和步骤，在需要本人决定时回复。含商务版和[经典版](https://stevelaitvt.github.io/ui-design/classic/) | [清单与 MCP](luma-todo/) |

<table>
<tr>
<td width="50%"><a href="https://stevelaitvt.github.io/ui-design/layouts/"><img src="docs/images/layouts.webp" alt="三种设备并排显示同一个界面"></a></td>
<td width="50%"><a href="https://stevelaitvt.github.io/ui-design/todo/"><img src="docs/images/todo.webp" alt="商务版的待确认事项、助手与任务列表"></a></td>
</tr>
<tr>
<td align="center"><a href="https://stevelaitvt.github.io/ui-design/layouts/"><strong>Luma Layouts</strong></a> · 18 种尺寸预设</td>
<td align="center"><a href="https://stevelaitvt.github.io/ui-design/todo/"><strong>Luma Todo</strong></a> · 个人与多助手协作</td>
</tr>
</table>

## 直接使用

[在线打开合集](https://stevelaitvt.github.io/ui-design/)，或下载 [Luma-Design.zip](https://github.com/SteveLaiTVT/ui-design/releases/latest/download/Luma-Design.zip)，完整解压后用浏览器打开 **index.html**。三个项目都可离线体验，Todo 的两种外观分别提供独立页面。无需登录，不用安装开发工具。联网时可按需下载以下资源。

| 文件 | 内容 |
| --- | --- |
| [设计资源包](https://github.com/SteveLaiTVT/ui-design/releases/latest/download/luma-design-kit.zip) | 42 组组件、320 个精选变体、明暗 SVG、3 个整屏模板、设计令牌和可选的 Figma 本地导入脚本 |
| [React 安装包](https://github.com/SteveLaiTVT/ui-design/releases/latest/download/luma-ui-1.0.0.tgz) | React 18.2 和 19 可用的 ESM 组件、类型声明、样式和主题 |
| [演示素材](https://github.com/SteveLaiTVT/ui-design/releases/latest/download/luma-assets.zip) | 内置图片、头像和三段合成音乐 |
| [Todo 商务版](https://github.com/SteveLaiTVT/ui-design/releases/latest/download/Luma-Todo.zip) · [经典版](https://github.com/SteveLaiTVT/ui-design/releases/latest/download/Luma-Todo-Classic.zip) | 单文件页面、本机 MCP 服务和接入说明 |
| [SHA256SUMS.txt](https://github.com/SteveLaiTVT/ui-design/releases/latest/download/SHA256SUMS.txt) | 发布文件的 SHA-256 校验值 |

将 React 安装包放到已有项目的 `package.json` 旁，执行 `npm install ./luma-ui-1.0.0.tgz`。组件用法、样式引入和主题配置见[接入示例](luma-ui/README.md#安装)。

## 从源码运行

使用 Node.js 24 LTS 和 npm 10 或更新版本。在仓库根目录运行以下命令。

~~~sh
git clone --single-branch https://github.com/SteveLaiTVT/ui-design.git
cd ui-design
npm ci
npm run build
npm start
~~~

打开 <http://127.0.0.1:4173/>。组件库、多端布局与 Todo 的静态演示分别位于 `/ui/`、`/layouts/`、`/todo/` 和 `/classic/`。源码变更后再次执行 `npm run build` 更新 `dist/`。只开发组件时可用 `npm run dev:ui` 启动热更新。

希望让本机助手共同维护一份真实清单时，构建后执行 `npm run start:todo`，打开 <http://127.0.0.1:4317/>，按[本机接入说明](luma-todo/README.md#使用本机-mcp)配置客户端。

## 验证与打包

先运行 `npm run build`。浏览器测试、MCP 集成测试与 PDF 生成需要 Chromium 和中文字体。可运行 `npx playwright install chromium`，或用 `LUMA_BROWSER` 指定浏览器可执行文件。

| 命令 | 用途 |
| --- | --- |
| `npm test` | 主题对比度、服务端渲染、下载校验、设计资源与离线包内容 |
| `npm run typecheck` | 检查各工作区的 TypeScript 类型 |
| `npm run test:browser` | 验证合集入口、文件下载、断网打开和关键交互 |
| `npm run test:browser -- --full` | 扩展到全部组件、设备尺寸、折叠姿态、触摸和无障碍规则 |
| `npm run test:mcp` | 用独立临时数据库检查并发协作、冲突处理、用户回复和重启恢复 |
| `npm run release` | 生成静态页面、完整组件包、13 页手册、离线合集与校验文件 |
| `npm run screenshots` | 从构建好的页面重新生成文档截图 |

## 隐私与许可

示例用户、订单、行程和任务均为虚构。动态取色在浏览器内完成。Todo 的示例与个人清单保存在当前浏览器，清理浏览数据可能造成丢失。本机 MCP 使用独立的 SQLite 数据库，只有接入本机服务的可信客户端才能参与同一份任务。请保留回环地址，勿将该服务转发到公网。

本仓库的原创代码与文档以 [MIT](LICENSE) 许可发布。演示图像为项目生成的素材，音频由[合成脚本](luma-ui/scripts/render-audio.py)生成。依赖、图标和字体保留各自的许可，见[第三方声明](luma-ui/THIRD_PARTY.md)与发布包中的 `NOTICES.txt`。
