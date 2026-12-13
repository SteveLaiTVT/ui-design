# Luma Todo

一份为人和多个助手设计的清单。打开后先看到需要你决定的问题，再看各项任务做到哪一步。只有外部等待需要写明恢复条件，普通任务可以没有截止时间。

![Luma Todo 商务版的选择卡片、协作助手和任务清单](../docs/images/todo.webp)

## 先看界面

在线体验 [商务版](https://stevelaitvt.github.io/ui-design/todo/) · [经典版](https://stevelaitvt.github.io/ui-design/classic/) · [三端对比](https://stevelaitvt.github.io/ui-design/todo/?preview=all)

下载 [商务版](https://github.com/SteveLaiTVT/ui-design/releases/latest/download/Luma-Todo.zip) 或 [经典版](https://github.com/SteveLaiTVT/ui-design/releases/latest/download/Luma-Todo-Classic.zip)，分别解压，直接打开其中的 **Luma-Todo.html**。演示数据均为虚构，选择车次、回复助手等操作只更改示例，不会产生真实预订或发送消息。

- **商务版**支持添加和编辑任务、拆分步骤、交接、确认与撤回。按 `N` 添加，按 `/` 搜索，按 `Esc` 关闭面板。在「示例空间」切换到「个人清单」可从空白开始。
- **经典版**以助手协作为中心，保留原始视觉风格和进展视图。业务逻辑与商务版共用一套本地服务。
- 通过空间菜单切换外观或打开「多端预览」，可以同时查看手机、折叠屏和平板布局。

<details>
<summary>查看经典版和三端对比</summary>

![经典版的进展和待确认事项](../docs/images/classic.webp)
![三种屏幕上的任务概览](../docs/images/devices.webp)

</details>

## 使用本机 MCP

需要 Node.js 22.13 或更新版本。解压后的协作包已经包含服务程序，无需再安装 npm 依赖。

~~~sh
node luma.mjs
~~~

在浏览器里打开终端显示的地址，默认是 <http://127.0.0.1:4317/>。协作空间初始为空。点「接入助手」可复制 stdio 配置。为不同助手生成配置时，用独立的固定标识。

~~~sh
node luma.mjs --config --as lan
node luma.mjs --config --as mo
~~~

分别把输出中的服务条目合并到对应 MCP 客户端。配置使用当前电脑的绝对路径，移动文件夹后请重新生成。助手可以通过 `team_join` 注册分工，用 `work_queue` 查找可做的步骤，通过 `task_get` 核对版本，再用 `step_update` 认领、交接、等待或完成。遇到需要本人判断的决定，使用 `ask_user` 提交问题。回复和后续操作可在任务详情中查看。

任务板负责记录和同步。助手由所接入的客户端运行，实际操作、权限确认和收到回复后的再次唤醒取决于客户端。完整使用方式见[商务版说明](开始使用.txt)和[经典版说明](classic/开始使用.txt)。

## 数据边界

| 模式 | 存放位置 | 谁能读写 |
| --- | --- | --- |
| 示例空间 | 当前浏览器 | 本机浏览器中的示例 |
| 个人清单 | 当前浏览器的本地存储 | 使用同一浏览器与来源的访问者 |
| 协作空间 | 用户主目录下的 `.luma-todo/board.sqlite` | 使用该目录的本机页面和可信 MCP 客户端 |

静态页面不提供共享后端。清理浏览器数据可能删除个人清单。隐私浏览和本地 HTML 的存储行为取决于浏览器。公共演示适合使用虚构数据。真实协作建议在本机服务中进行。

服务只监听回环地址。可用 `LUMA_PORT` 更改端口，用 `LUMA_DATA_DIR` 指定数据目录。默认通过 stdio 接入，HTTP MCP 默认关闭。只接入可信助手，同一任务板的所有参与者都可读取任务和回复。请勿将服务转发到公网或在任务中写入凭据。备份前关闭网页服务和全部相关 MCP 进程。

## 从源码运行

在仓库根目录使用 Node.js 24。

~~~sh
npm ci
npm run build
npm run start:todo
~~~

商务版在 [src](src/)，经典版在 [classic/src](classic/src/)，共享状态转换在 [src/state.ts](src/state.ts)，协议与 SQLite 存储在 [service](service/)。构建结果位于 `luma-todo/release/`。修改后可用 `npm run build -w luma-todo` 重建。

使用 `npm run test:mcp` 检查事务冲突、并发认领、助手交接、用户决定和重启持久化。用 `npm run test:browser -- todo` 检查任务操作、预览和小屏边界。两者的浏览器部分都需要 Chromium。

[返回合集](../README.md) · [MIT 许可](../LICENSE) · [第三方声明](../luma-ui/THIRD_PARTY.md)
