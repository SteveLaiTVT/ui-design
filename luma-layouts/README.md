# Luma Layouts

把同一个组件放在手机、折叠屏和平板上，一边改属性，一边比较导航、列数和留白。三个预览都能操作，共用 [Luma UI](../luma-ui/) 的组件、材质、配色和代码示例。

![手机、折叠屏和平板并排呈现 Luma 组件库](../docs/images/layouts.webp)

## 上手体验

[在线体验多端布局](https://stevelaitvt.github.io/ui-design/layouts/)，或打开 [离线合集](https://github.com/SteveLaiTVT/ui-design/releases/latest/download/Luma-Design.zip) 中的 **Luma-Layouts.html**。宽屏可点「三端对比」，手机可以选择「本机宽度」。在任意设备打开一个组件，修改尺寸、状态或外观，其他画面会随之更新。

| 设备 | 尺寸预设 | 布局变化 |
| --- | ---: | --- |
| 手机 | 5 | 从 320 到 430 像素宽，底部导航，窄屏单列 |
| 折叠屏 | 7 | 外屏、左右分栏和上下分区，按折痕留出间距 |
| 平板 | 6 | 竖屏和横屏使用不同网格，空间充足时展开侧栏 |

- 用「布局网格」核对安全间距和内容区域。在「布局规范」查看当前尺寸下的参数。
- 在组件详情里收藏多个配置，切换到「我的收藏」再调回同一组合。
- 点「保存」可下载完整多端页面、隐藏预览工具栏的自适应页面或包含当前配置的 JSON。
- 预览按 CSS 像素和指定折痕计算。真实设备的物理折痕、浏览器工具栏、软键盘和系统字体仍需上机确认。

## 从源码运行

在仓库根目录使用 Node.js 24 和 npm 运行以下命令。

~~~sh
npm ci
npm run build
npm start
~~~

打开 [本地多端布局](http://127.0.0.1:4173/layouts/)。修改布局后，运行 `npm run build -w luma-layouts`，可直接打开新生成的 `luma-layouts/output/Luma-Layouts.html`。重新执行根目录构建可同步更新合集。浏览器测试使用 `npm run test:browser -- layouts`，按[根目录说明](../README.md)准备 Chromium。

## 代码位置

| 文件 | 用途 |
| --- | --- |
| [src/model.ts](src/model.ts) | 设备预设、屏幕形态、网格和共享状态 |
| [src/host.tsx](src/host.tsx) | 切换设备、联动预览和导出 |
| [src/screen.tsx](src/screen.tsx) | 单个视口的应用入口 |
| [src/library.tsx](src/library.tsx) | 组件目录、变体与详情面板 |
| [build.mjs](build.mjs) | 内嵌脚本、字体、图片和音频 |

[返回合集](../README.md) · [MIT 许可](../LICENSE) · [第三方声明](../luma-ui/THIRD_PARTY.md)
