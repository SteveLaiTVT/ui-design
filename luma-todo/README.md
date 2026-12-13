# Luma Todo

一份为人和多个助手设计的清单。打开后先看到需要你决定的问题，再看各项任务做到哪一步。只有外部等待需要写明恢复条件，普通任务可以没有截止时间。

![Luma Todo 商务版的选择卡片、协作助手和任务清单](../docs/images/todo.webp)

## 先看界面

公开版本 [商务版](https://stevelaitvt.github.io/ui-design/todo/) · [经典版](https://stevelaitvt.github.io/ui-design/classic/) · [三端对比](https://stevelaitvt.github.io/ui-design/todo/?preview=all)

下载 [商务版](https://github.com/SteveLaiTVT/ui-design/releases/latest/download/Luma-Todo.zip) 或 [经典版](https://github.com/SteveLaiTVT/ui-design/releases/latest/download/Luma-Todo-Classic.zip)，分别解压，直接打开其中的 **Luma-Todo.html**。演示数据均为虚构，选择车次、回复助手等操作只更改示例，不会产生真实预订或发送消息。

- **商务版**支持语音和文字录入、步骤拆分、任务交接、确认与撤回。按 `N` 打字，按 `Shift + N` 打开完整表单，按 `/` 搜索，按 `Esc` 关闭面板。在「示例空间」切换到「个人清单」可从空白开始。
- **经典版**以助手协作为中心，保留原始视觉风格和进展视图。业务逻辑与商务版共用一套本地服务。
- 通过空间菜单切换外观或打开「多端预览」，可以同时查看手机、折叠屏和平板布局。

<details>
<summary>查看经典版和三端对比</summary>

![经典版的进展和待确认事项](../docs/images/classic.webp)
![三种屏幕上的任务概览](../docs/images/devices.webp)

</details>

## 说件事

点声波，允许麦克风后直接说。说完可以点「说好了」，或停顿后单独说「就这些」。只有浏览器返回可识别的完整结束语时才会自动保存。普通停顿不会提交。切换到键盘可以接着写，回车提交，`Shift + Enter` 换行。点「手动填写」可单独设置步骤和负责人。

| 输入 | 清单里的结果 |
| --- | --- |
| 给小林回电话 | 新增一行，可以撤销 |
| 下周五去上海出差，从杭州坐高铁，帮我找会场附近的酒店，每晚不超过 600 元，先别订 | 提取时间、路线、房费上限和预订限制，列出交通、住宿和汇总三个步骤 |
| 帮我看看周六去杭州的高铁 | 先保存，接着问出发地。点「稍后再说」后可在任务详情里继续补充 |

在示例空间点键盘，再点「体验语音示例」，可以跳过麦克风。独立页面支持 `?capture=demo` 和 `?capture=text` 两个入口。前者使用示例空间，不会启用麦克风。点「换个例子」可以在出差和选购场景之间切换。用 `?capture=demo&example=compare` 可直接体验选购示例。多端对比用 `?preview=all`。

**语音与保存**。Web Speech API 的可用性取决于浏览器、权限和网络。优先使用 HTTPS 或本机回环地址。浏览器可能把音频交给其识别服务，Luma 本身只保存文字和提取出的任务信息。取消录入、切换到后台或离开页面会停止收音。未提交的新任务草稿只在当前页面内保留，刷新后会丢失。录入时间不会创建系统闹钟。

**应用内的整理助手**。没有接入模型时，页面使用 [本地中文规则](src/intake.ts) 生成标题、要点、步骤和一个必要问题。原话会保留在任务说明中。单文件不携带 API 密钥，不会自行联系外部模型。需要接入真实助手时，宿主可实现 `window.lumaTaskAgent.organize`，参数和返回类型见 `TaskAgent` 和 `TaskOutline`。提交时调用一次，输入包括本次描述、当前空间的助手标识与分工、语言和取消信号。宿主负责告知用户数据去向并保护访问凭据。

录入过程中会在本地持续更新摘要。宿主可以选择实现 `window.lumaTaskAgent.preview` 处理实时片段。文本变化后等待 360 毫秒再调用，后续输入会中止先前请求。预览只读，不会写入任务或分派助手。接入外部服务前，需让用户了解未提交的文字也会被传给该服务。补充时 `followUp` 包含之前的原话、任务结构、待答问题和本次回复。撤销本次补充只回退最近一次修改。

返回的标题最多 88 字，步骤最多 30 项，每项不超过 96 字。每条要点包含 `kind` 和 `text`，支持 `time`、`route`、`budget` 和 `note`。可选的 `question` 用来追问，`suggestedOwner` 仅能建议已有助手。超时或返回内容无效时使用本地整理并提示。关闭整理面板会发出取消信号。

**执行与分工**。录入后先由用户持有，协作空间的其他成员可以读到任务。点「交给助手」或指定人名才会放入相应的执行队列。已有的时间和限制会随任务出现在 `task_get` 和 `work_queue` 里。示例中的助手只演示分工。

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

用 `npm test -w luma-todo` 检查文字整理与任务保存，用 `npm run test:browser -- todo capture` 检查模拟语音事件、键盘、追问和跨屏布局。使用 `npm run test:mcp` 检查事务冲突、并发认领、助手交接、用户决定和重启持久化。用 `npm run test:browser -- todo` 检查任务操作、预览和小屏边界。两者的浏览器部分都需要 Chromium。

[返回合集](../README.md) · [MIT 许可](../LICENSE) · [第三方声明](../luma-ui/THIRD_PARTY.md)
