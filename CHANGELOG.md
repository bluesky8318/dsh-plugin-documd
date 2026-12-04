# Changelog

版本按时间倒序。安装时始终**零构建**（`lib/` 与 `assets/viewer/` 随包提交），
因此每个 tag 对应的源码树都是可安装的完整树。

## 2.0.0（2026-12-04）— 包名改为 `dsh-plugin-zn-documd`，显示名改为「Zn docu.md 预览」

这是一次**插件身份改名**，不是 docu.md 渲染引擎升级。GitHub 仓库同步改为
`bluesky8318/dsh-plugin-zn-documd`，旧仓库地址由 GitHub 保留重定向；中英文显示名分别为
「Zn docu.md 预览」和「Zn docu.md Preview」。历史提交、tag 与 Release 均保留。

### 安装与配置迁移

包名同时是 Cordis 插件 id、客户端模块 id、设置卡片 key 和若干派生注册 id 的前缀。
因此 2.0.0 不能视为旧包的原位升级：旧配置行不会自动改名，公开插件索引也必须指向新包名和新版本。
先记录旧设置卡片中的自定义值，再执行：

```sh
dsh plugin --profile desktop remove dsh-plugin-documd
dsh plugin --profile desktop add github:bluesky8318/dsh-plugin-zn-documd#v2.0.0
```

重新安装后，在 **设置 → 插件 → Zn docu.md 预览** 手动恢复旧包的自定义值。配置键不变，逐项对应即可：
`mode: auto → 自动`、`surface: conversation → 会话视图`、`priority: extension → extension`；
若旧值不同，以之前记录的值为准。普通用户仍按 README 的安装命令操作，不要同时启用新旧两个包。

### 为兼容而保留的协议与存储

以下名字是已有文档、宿主入口或浏览器持久化状态的一部分，**不随包名改动**：

- HTTP 路由 `/docu-preview`；
- tab kind `documd`、`documd-native`、`documd-unsupported`；会话视图 id `documd`；locale namespace `documd`；
- localStorage 键 `dsh-plugin-documd:preview-choice`、`dsh.documd.conversation.` 与 `dsh-documd:` 前缀。

「打开方式」和「用 docu.md 阅读」中的 docu.md 指渲染引擎，也保留原名；插件列表、设置卡片及设置跳转提示
使用新品牌名。这样改名不会清空「打开方式」选择、会话最近打开记录或 viewer 自身设置。新增命名单测固定这些兼容边界，
`PLUGIN_ID`、package/lock、tsdown 客户端握手、bundle 配置和派生注册 id 则全部使用新包名。

版本号在 `package.json`、`package-lock.json` 与 `ASSET_VERSION` 统一升至 `2.0.0`；viewer 资产路径随之变为
`/docu-preview/viewer/2.0.0/…`。渲染功能与 1.1.0 保持一致。

## 1.1.0（2026-12-03）— 版本协议改为 `engines.dsh` 开放范围 + 会话视图渲染

### ① 新版 dsh 装不上 → 改用 `engines.dsh: ">=0.2.1-rc.5"`

现象：dsh 升到 0.2.2 系列后安装/启用本插件报 `incompatible-version`。根因是 1.0.x 没写
`engines.dsh`，闸门退回看 `peerDependencies`，而 `@deepseek-ai/dsh-tools` 被钉成精确的
`0.2.1-rc.5`（它从来没被 import，纯粹借它触发闸门），运行时版本一变就不满足。

修法（与 `dsh-plugin-zn-agent-client` 同一套协议）：

- `package.json` 新增 `"engines": { "dsh": ">=0.2.1-rc.5" }`——dsh 的
  `evaluatePluginCompatibility()` 看到 `engines.dsh` 就**只看它**（`semver.satisfies(..., { includePrerelease: true })`），
  peer 不再参与；下限是本插件对齐过的版本，**不设上限**：本插件只用公开稳定接口
  （`webServer` / `sidebarRightTabs` / `sidebarRight` / `documentPreviews` / `slots`），没有独特 API。
- 删除 `@deepseek-ai/dsh-tools` peer；`@deepseek-ai/cordis` peer 从 `~4.0.5` 放宽为 `>=4.0.5`
  （0.2.1-rc.5 带 4.0.5，0.2.2-rc.5 带 4.1.0）。
- devDependencies 对齐 0.2.2-rc.5（新增 `dsh-client-ui-conversation` / `dsh-client-ui-session` /
  `dsh-client-store` / `dsh-client-ui-sidebar-documentpreview` 的类型依赖），`schemastery` ~3.19.0
  （宿主 asar 内同为 3.19.0，仍内联进 `lib/index.js`）。
- 已用 dsh 自带 `evaluatePluginCompatibility()` 判定：对 0.2.1-rc.5 / 0.2.2-rc.5 / 0.2.3-rc.1 / 1.0.0
  均通过；同一段代码对旧版 manifest（无 `engines`、`dsh-tools` 钉 0.2.1-rc.5）在 0.2.2-rc.5 上判为不兼容。

### ② 会话视图渲染 + 设置卡片 + 更好找的入口

背景：1.1.0 的第一版把会话视图藏在 `surface: conversation` 后面，而默认值是 `sidebar`、默认模式又是
`manual`——装上之后界面上看不到任何 docu.md 的痕迹。这一版改成"装完就找得到"：

- **`surface` 默认 `conversation`，并且只在这个取值下注册「文档」视图**：会话顶部（「对话」旁边）的
  `conversation.view` 列表项（id `documd`，order 30，label 走 locale）随 `surface` 单独注册 / 注销，
  改成 `sidebar` 它就从顶部消失，不占位置；其它注册（tab 类型、设置卡片、文件树入口）不受影响。
  视图自带工具条（文件名/路径、**打开方式**、**渲染位置**开关、在右侧栏打开、刷新、关闭）和空态
  （路径输入框 + 「最近打开」，按会话存 localStorage，最多 20 条）。
- **打开时落在哪里**：「文档」视图正显示 → 打开的文档直接在视图里渲染，右侧栏不开标签页（见 ⑤）；
  停在别的视图 → 文档照常在右侧栏渲染并给一行提示，
  之后切到「文档」视图会显示最近打开的文档并收起只是镜像它的标签页。`sidebar` = 和 1.0.x 一样始终在
  右侧栏。从视图工具条点「在右侧栏打开」的文件会被钉在右侧栏，不收起。
  宿主只渲染当前选中的视图、插件不能替用户切换视图，所以每个会话第一次要点一下「文档」chip（选择按会话记住）。
- **设置卡片**：注册 `plugins.bundle.config`（key = 包名），在 **设置 → 插件 → docu.md** 里直接改
  `surface` / `mode` / `priority` / `rememberChoice`，保存后立即生效（不用重启）；写回的就是 profile 的
  `cordis.patch.yml`，和手改配置等价。视图和 docu.md 标签页工具条上还有一组
  **渲染位置：会话视图 / 右侧栏**开关，一键切换同一份配置。
- **文件树右键「用 docu.md 阅读」**：装了 `dsh-better-sidebar` 时通过它的 `registerFileAction` 加一项
  （可选服务，没有就跳过），`markdown / 代码 / 图表` 文件上出现，点名 `kind: documd` 打开。
- **`manual` 模式下 `docu.md` 以 `fallback` 档注册**：只被点名（文件树右键、视图里的「在右侧栏打开」），
  不参与文件点击竞争；PDF/图片（native）在 `manual` 下不注册，Office 卡（unsupported）仍是 `builtin`。
- iframe 核心抽成 `DocumentFrame`，右侧栏 tab、官方「打开方式」内嵌和会话视图三处共用。

### ③ 打开文件报 `path escapes the workspace root`

现象：在「文档」视图里输入路径、文件树右键「用 docu.md 阅读」、或对话里的绝对路径链接，两种渲染位置下
都报 `预览失败：path escapes the workspace root`；只有会话内的相对路径地址能打开。

根因：这些入口生成的是不带会话的 `dsh-resource://file/absolute/<绝对路径>` 地址。宿主半边对这类地址只能
按"部署默认根"核对，而桌面版 dsh 的 `sandboxPolicy.workspaceRoot` 没有值，`workspaceRoot` 配置又留空，
最后回退到 `process.cwd()`——profile 目录。任何真实文件都不在里面。（dsh 自己的所有打开入口都生成
`…/file/session/<sid>/<路径>` 地址，由会话担保，从不产生这种地址。）

修法：

- `fileAddressForPath(sessionId, path)` 有会话时一律生成会话地址，绝对路径保持绝对
  （`…/file/session/<sid>//Users/me/a.md`，官方 `parseFileAddress` 原样读回），走会话工作区核对；
  只有没有会话时才退回 `absolute` 作用域。
- `POST /api/session` 接受可选的 `sessionId`（发起请求的 tab / 视图所在会话），宿主半边用它的工作区
  （`header.cwd` + 当前工作目录，活动会话取不到再用持久化的 `header.cwd`）核对不带会话的地址，
  并把作用域记在 token 上，`/api/file`、`/api/asset` 复核时用同一组根。
- 完全不带会话的请求只认**当前打开着的**工作区：所有活动会话的 cwd + `sandboxPolicy.workspaceRoot`
  （+ 配置根），不再拿 `process.cwd()` 当唯一依据。
- 仍被拒绝时，403 响应带 `roots`，界面上的错误直接列出当前允许的目录和两个解决办法。
- 包含性检查本身不变（归一化 + realpath）：viewer 的 iframe 与应用同源，workspace 约束是它唯一的读取边界；
  不在任何打开着的工作区里的文件仍然拒绝，需要时把目录加进 `workspaceRoot`。

### ④ 视图里的「打开方式」

`surface: conversation` 让本插件排到了其它渲染方前面（`priority: extension`），所以「文档」视图和右侧栏
tab 的工具条上都加了同一个 **打开方式** 下拉：列出对当前文件登记过的其它渲染方——其它插件的（如
`dsh-better-sidebar` 的编辑器）和官方的文本预览——选哪个就把这个文件交给谁（在右侧栏打开，
视图回到空态）。开了「按扩展名记住选择」时以后同类文件点击也直接用它；下拉旁的「恢复默认」清除。
1.0.x 里这个下拉只在右侧栏 tab 里有。

### ⑤ 文件树点一下，右侧栏闪一下、还同时显示

现象：`priority: extension` 下点文件树，docu.md 的标签页在右侧栏一闪而过，最后停在别的插件上，而「文档」
视图里显示了文件——看起来像"点击打开的不是 docu"，又像"右侧栏和视图同时响应"。

根因：宿主所有打开入口都直接开标签页，没有"打开前"的钩子；本插件只能让标签页挂载后再把文档交给视图、
关掉自己（会先撑开右侧栏、闪一下标签页，再落回别的插件）。优先级本身没问题：`extension` 档 + 更长的
全地址 pattern 在宿主排序里确实排第一。

修法：

- `installOpenRedirect` 给 `ctx.sidebarRight` 的 `openResource` / `openResourceIn` 套一层（宿主的
  `tab.actions.openResource` 也走后者）：轮到 docu.md **且**「文档」视图正在显示 → 直接把文档交给视图，
  不开标签页，右侧栏不动；同一文件已有的 docu.md 标签页顺手关掉。其余情况原样交给宿主。
- 「在右侧栏打开」的文件钉在右侧栏：同一文件之后再点也去右侧栏，直到标签页被关掉（钉随标签页存在）。
- 标签页挂载后的转交逻辑保留（`preview-tab`），作为绕过这一层的调用的兜底；它现在也遵守上面的钉。
- `ctx.sidebarRight` 是 cordis 的 traceable proxy：`defineProperty` / `delete` 落到服务实例上，所有读取方
  看到同一层；插件重载时原样还原。宿主将来若提供打开前钩子，这一层可以整体替换。

其它：`/api/options` 增加 `surface`；`cordis.patch.yml` 增加 `surface: conversation`；locale 描述同步；
`ASSET_VERSION` 升至 `1.1.0`；新增 devDependency `@deepseek-ai/dsh-client-ui-settings`（`configForms` 类型）。
单测 75 → 145（新增 conversation store / `fileAddressForPath` / planRegistrations / settings controller /
registration with fake host / file action / 会话担保的地址解析 / open redirect / client-log / telemetry /
view-switch / 持久帧 token）。

### ⑥ 排障：客户端轨迹 + 渲染兜底

现象：桌面端反馈"文档视图闪一下后白屏""设成右侧栏后点击没反应"，但桌面 GUI 用启动令牌鉴权，插件作者
从外面既打不开也看不到 console，无法复现。

修法：

- 客户端半边把每一步决定 POST 到宿主的环形缓冲（`/api/client-log`，最多 400 条）：生命周期、每个
  注册的成败（`client.registered` / `client.registerError`）、`mode` 重排、打开被谁接住
  （`client.open`：winner / surface / viewActive / answered）、标签页转交、视图挂载、渲染状态与错误。
  `debug: true` 时 `GET /docu-preview/api/client-log` 读回；平时只进内存、不出机器。
- 每个注册各自 try/catch：一个 id 被占或服务缺失只跳过那一项，其余入口照常；`apply` 的三个步骤
  （设置卡片 / core / 视图）互不拖累。之前任何一处抛错都会让整个 `apply` 半途而废——表现为"点击
  没反应、不是 docu 打开的"。
- 「打开方式」候选的标题是文件名，两个别的查看器会长得一模一样；同名时附上定义 id
  （`README.md · dsh-better-sidebar:editor`）。
- `DocumdBoundary`：视图 / 标签页 / 文档正文渲染抛错时不再把整块交成白屏，而是原地显示错误卡片
  并提供重试，错误连同组件栈写入轨迹。`.dm-conversation` 加 `min-height: 320px`，宿主没来得及发布
  视口高度时也不会塌成 0。
- 单测 130 → 138（client-log 路由、telemetry、候选标签）。

实测：在隔离的 `dsh web` 验证配置（装了 `dsh-better-sidebar` 0.33.0）里用 ego-browser 跑通三条路径——
视图显示时点文件树 → 文档进视图、右侧栏不开标签页；设成右侧栏 → 开 docu.md 标签页；右键
「用 docu.md 阅读」 → 视图显示时进视图，否则进右侧栏。桌面壳（Electron）本身仍未能由 agent 实测。

### ⑦ 点文件自动切到「文档」视图

现象：停在「对话」时点文件，文档落在右侧栏，还要再手点一次 chip。

调研：dsh 0.2.2-rc.5 的 `dsh-client-ui-conversation` README 写明 View 选择只有两条路——用户点顶部 chip 或
More 菜单的 `onOpen(id)`，以及 shell 在会话绑定时读回持久化偏好；"绝不选择第一个已注册 View"，也没有任何
给插件的切换 API（`conversation.view` 的 `openView` 只给当前显示的视图自己用）。

修法：`view-switch.ts` 在打开前按标题找 `data-conversation-tabs` 里的「文档」chip 并替用户按一下（已是当前视图
则不动）；找不到就退回右侧栏（新会话没有视图区、chip 折叠进 More 菜单时不硬切）。这是 DOM 桥而不是 API：
宿主改结构会安静失效，行为回到 ⑤ 之前的"落在右侧栏 + 提示"。

### ⑧ 会话视图的承载方式重做：一帧常驻、原位换文档

现象：换一份文档整帧重载——又付一次约 0.8 s 的查看器启动，期间白屏；桌面端还出现过"闪一下后白屏"
（agent 未能复现，轨迹显示发布与转交都正常、没有 JS 错误，怀疑是 Electron 对滚动容器里大 iframe 的合成）。

修法：

- `DocumentFrame` 改为**每个视图 / 标签页一个常驻 iframe**：第一份文档启动查看器，之后的文档用
  `OPEN_DOCUMENT` 原位替换（实测 10–50 ms），不再 `key={token}` 重建帧；帧的 `src` 在一代帧内固定，
  新文档的 token 随消息带进去，查看器在渲染前切到它（相对图片仍能解析）。
- 首次渲染前盖一层随主题的占位，查看器回执 `VIEWER_RENDERED` 才揭开（之前的占位只盖到正文读完，
  不盖 0.6–0.9 s 的启动期）；12 s 没有回执 → "没有在规定时间内完成渲染"卡片 + 重试（重建这一帧）；
  查看器自身报错走同一张卡片。渲染后记一条几何信息（帧尺寸、文档高度、背景色）进客户端轨迹，白屏
  问题可以直接从 `/api/client-log` 看现场。
- `index.html` 按 `?theme=` 先给页面底色，查看器启动前不再是白底。
- 视图高度改为 `视口 − 输入区`，输入框不再被顶出会话区。
- 持久帧的 token 有效期 6 h（`POST /api/session` 带 `frame: true`），普通打开仍是 `tokenTtlMs`。
- 桌面端"点击不是 docu 打开的"的另一个来源：**按扩展名记住的打开方式**。轨迹显示是本插件自己按记住的
  选择把文件交给了别的查看器（`client.open kind "editor"` / `"text"`）。在「打开方式」下拉旁点「恢复默认」
  即可清除。

实测（隔离验证实例，ego-browser）：从「对话」点聊天里的文件链接 → 自动切到「文档」并渲染（186 ms），右侧栏
不动；视图里连续换三份文档 → 同一个 iframe 元素、无占位、无超时，35–1296 ms；切到右侧栏 → 开标签页正常，
再切回会话视图 → chip 回来、镜像标签页被收起。

单测 138 → 145。

升级：`dsh plugin --profile <name> add github:bluesky8318/dsh-plugin-documd#v1.1.0`，然后
**刷新（Cmd+R）或重启 dsh**。装好后：点会话顶部的「文档」chip → 视图里输入路径或点最近打开；
或在文件树右键 → 「用 docu.md 阅读」。想让点击文件直接用 docu.md：设置 → 插件 → docu.md，
把「文件点击由谁打开」改成 `auto`、档位 `extension`（装了 `dsh-better-sidebar` 时必须 `extension`）。

## 1.0.1（2026-11-07）— 修「装了 better-sidebar 后永远抢不到文件」

GUI 排查发现：装了 `dsh-better-sidebar` 后，点文件树里的任何文件永远打开它的 editor tab，
documd 的 viewer 排不上。根因是 tab 竞争排序（`sidebar-right` 的 `candidates()`：
band 降序 → 命中 pattern 长度降序 → 注册顺序）叠加了两个劣势：

- documd 按 `priority: builtin`（档位 2）注册，而 better-sidebar 的 editor tab 是
  `extension`（档位 3）—— **跨档比较先于 pattern 长度**，短模式再长也没用；
- 即使同档，documd 的 `*.md` 式短 glob（4–6 字符）也短于 editor 的
  `dsh-resource://file/**`（22 字符）。

修法（两处配合，缺一不可）：

- `patternsForCategory` 改发**全地址冒号 glob**：`dsh-resource://file/**/*.md`（27 字符），
  在 `extension` 档内以 pattern 长度平局裁决压过 editor 的 22 字符模式；
- patch 配置需同步加 `priority: extension`（host 热加载，无需重启）：
  `- id: dsh-plugin-documd / config: { mode: auto, priority: extension }`。

新增 `bandForCategory(plan, category)` 纯函数：`extension` 档下 **unsupported 提示卡自动
降级到 `builtin`** —— 本插件不渲染的格式（zip/mp3/无扩展名文件）绝不抢 extension 档
editor 的活，只压官方 text 兜底。GUI 已双向验证：`README.md` → documd viewer（editor
开启状态下）；`LICENSE` → 仍归 better-sidebar editor。75/75 单测通过（新增 pattern
长度下限与 picomatch 作用域匹配测试）。

其它：

- `package-lock.json` 重建：192 条 `resolved` 全部指向不可达的公司镜像
  `npmrepo.corp.qunar.com`（历史环境遗留），现改为官方 npm registry（npm 11+ 形态，
  默认源的包省略 `resolved`，跟随安装方配置）；devDependencies 补 `picomatch` /
  `@types/picomatch`。
- `ASSET_VERSION` 随版本升至 `1.0.1`（发行约定：版本号与 package.json 一致，使不可变的
  `/viewer/1.0.1/` 子树失效缓存；重启 dsh 后生效，期间旧 1.0.0 地址仍由内存中的旧 host
  半边正常服务）。

安装：

```sh
dsh plugin --profile desktop add github:bluesky8318/dsh-plugin-documd#v1.0.1
```

## 1.0.0（2026-11-03）— 首个正式版

首个经过完整 GUI 验收的正式版本：安装、启动、打开预览、长文滚动、切换预览方式全部手点通过。
本版**没有功能改动**，只做版本收敛与发布工程：

- `package.json` / `package-lock.json` / `src/shared/contract.ts` 的 `ASSET_VERSION` 统一到 `1.0.0`，
  资产路径随之变为 `/docu-preview/viewer/1.0.0/…`（旧版本路径返回 404，避免混用缓存）；
- 新增本文件，并把 README 的「当前状态」改为已验证结果、补「发版流程」与三条已知限制；
- 修正 `NOTICE` 里「vendor 是 git submodule」的过时描述（0.1.4 起已移除 submodule）。

安装：

```sh
dsh plugin --profile desktop add github:bluesky8318/dsh-plugin-documd#v1.0.0
```

## 0.1.6 — 修「打开慢」与「不能滚动」

GUI 实测 0.1.5 后报了两个问题：首屏明显比官方 Markdown 预览卡，且长文档没有滚动条。
两个都是先量化再修的（dev harness，`dev/sample/medium.md`，600 px 固定高容器）：

| 指标 | 修前 | 修后 |
| --- | --- | --- |
| 打开 → 首屏 | 2205.8 ms | 827 ms |
| viewer 渲染段 | 1604.9 ms | 135 ms |
| iframe 启动 | ~870 ms | ~650 ms |
| 重复打开的网络字节 | 3.9 MB | 0 |

**不能滚动**：引擎自己滚的是 `#markdown-wrapper`（`element.ts` 里 `target.closest('#markdown-wrapper')`），
而 0.1.5 的 iframe 文档只有 `#docu-preview-root`，引擎退到没有高度、没有 `overflow` 的
`#markdown-content`，再被 `body{overflow:hidden}` 裁掉。修法：

- viewer 文档补回 `#markdown-wrapper`（`height:100%; overflow-y:auto; margin:0 !important`），
  让滚动发生在 iframe 内；
- 宿主 `.dm-pane` 为 `overflow:hidden`、`.dm-frame` 为 `flex:1 1 auto; min-height:0; height:100%`，
  保证 frame 能被压缩，不会形成第二层滚动或裁切。

**打开慢**：两个放大点，都是实测定位的。

- `element.ts` 首次显示前会轮询等 `#mv-content-styles` 与 `#theme-dynamic-style`，上限 1500 ms；
  这两个标签只在 Chrome 扩展宿主里被注入，本插件永远等不满 → 每次首屏白等约 1.6 s。改为 boot
  阶段就 `loadAndApplyTheme()`（顺带写出 `#theme-dynamic-style`），并在 `index.html` 里放一个空的
  `<style id="mv-content-styles">` 占位。
- 静态资源每次重下：`resource.fetch` 原用 `cache:'no-cache'`、响应只有 `max-age=300`，每次开 tab
  都要重校验 3.7 MB 的 `viewer.js`。改为版本化路径 + 该子树 `immutable` 长缓存 + `ETag`/`304`，
  客户端在插件激活时 `preload` `viewer.js`/`styles.css`，并在拿到 token 后立刻建 iframe、正文并行读取。

另加：`POST /api/metrics` 记录每次打开的分段耗时（ring buffer 8 条），`debug:true` 时在
`/api/diagnostics` 里可见；客户端 `preloadViewer()` 预热；`tests/assets.spec.ts` 用断言锁住滚动容器链。

## 0.1.5 — 按地址作用域解析 workspace + 预览方式可切换

**`no such file in the workspace`**：dsh 对 workspace 内文件给出的是
`dsh-resource://file/session/<sid>/<相对路径>`（session 作用域 + 相对路径），而 0.1.4 在
`workspaceRoot` 留空时回退 `process.cwd()`——桌面版 dsh 的 cwd 不是会话工作区，`realpath` 全失败。

- 新的解析顺序与 dsh 官方 workspace 文件服务一致：session `header.cwd` →
  `sandboxPolicy.workspaceRoot` → 配置的 `workspaceRoot`（`;` / `,` 多根）→ `process.cwd()`；
- 等价路径规则改为「归一化 + realpath 双重包含性」而不是字符串前缀比较：正/反斜杠、
  `.`/`..`、junction/symlink 的根、盘符大小写都正确处理；`realpath` 失败时回退归一化路径，
  保证不存在的文件给 404 而不是误判越权；归一化后仍在根外 → 403 `outside_workspace`；
- `debug:true` 的 `/api/diagnostics` 回显原始 URI、roots、每个候选的
  `candidate/realPath/stat/contained/fallback`。

**预览方式切换**：新增 `mode`（`manual` 默认 / `auto` / `off`）、`priority`
（`extension` / `builtin` / `fallback`）、`rememberChoice`。默认不抢右侧栏 tab，只注册到官方
`documentPreviews`（「打开方式」下拉）；`auto` 才按优先级 claim。三个切换入口共享
`candidates()`：官方下拉、tab 顶部工具条、unsupported 提示卡（可把 `.docx` 等转交给未来的
Office 插件）。按扩展名把选择记到 `localStorage`。

## 0.1.4 — 移除 vendor submodule

pnpm 装 git 依赖时会执行 `git submodule update --init --recursive`，上游引擎的嵌套 submodule 用
SSH URL，在没有 SSH key 的机器上直接 `Permission denied (publickey)`。因此仓库不再有
`.gitmodules`：`vendor/markdown-viewer/` 不入库，改由 `scripts/vendor-install.mjs` 按固定 SHA
下载 tarball 物化（仅重建 viewer 时需要）。运行期只读 `assets/viewer/`，完全不碰 vendor。
`check:packaging` 会在出现 `.gitmodules` 时报错。

## 0.1.3 — 内联 schemastery

本地 clone / overlay（`--patch` 指向 `file://`）没有 `node_modules`，而 `@deepseek-ai/schemastery`
是宿主的内部依赖、插件解析链看不见，0.1.2 的 `ERR_MODULE_NOT_FOUND` 由此而来。改为
`deps.alwaysBundle` 内联进 `lib/index.js`（版本钉 `3.18.5`，与宿主 asar 内同一份代码；cordis 只按
`StandardSchemaV1` 鸭子类型调用，不存在双实例问题）。同时新增 `check:packaging` 守卫：扫描
`lib/*.js` 的裸模块引用，凡不是 `node:` 内置也不是 peer 的一律失败。

## 0.1.2 — 对齐 dsh 0.2.1-rc.5

`dsh-host-webserver` 的服务注入名从 `httpServer` 改为 `webServer`；兼容闸门（
`evaluatePluginCompatibility()` → `unmetRequirements()`）只认以 `@deepseek-ai/dsh` 开头的 peer，
因此 `peerDependencies["@deepseek-ai/dsh-tools"]` 改为**精确** `0.2.1-rc.5`（rc 之间可能有 API
变动，范围匹配不安全）。7 个 `@deepseek-ai/dsh-*` devDependency 同步到同一版本。

## 0.1.1 — 安装时零构建

pnpm 不允许 git 依赖跑 `prepare`（`ERR_PNPM_GIT_DEP_PREPARE_NOT_ALLOWED`）。移除所有安装期脚本
（`prepare`/`preinstall`/`install`/`postinstall`），把 `lib/` 与 `assets/viewer/` 提交进仓库，
安装即用，不触发任何构建。

## 0.1.0 — 最初实现：调研结论与迁移路径

**调研结论**

1. dsh 0.2.1-rc.5 的插件面够用：`ctx.webServer`（同源挂载 HTTP）、`ctx.sidebarRightTabs`、
   `ctx.slots` 的 `sidebar.right.pane.tab`、`ctx.documentPreviews`、`ctx.sidebarRight.openResource`；
   但它不提供「插件自带 iframe 沙箱」的现成能力，viewer 静态资产必须由插件自己按同源路由提供。
2. docu.md 的渲染核心是 Chrome 扩展代码（`markdown-viewer-extension` v6.0.0，**GPL-3.0-only**），
   直接依赖 `chrome.*` API。迁移路径是给引擎加一个 `'dsh'` 平台并实现它的 `PlatformAPI`：
   `viewer/src/webview/api-impl.ts` 把文件/资产读取换成插件自己的 HTTP + token；构建入口
   `viewer/build.js` 是上游 `vscode/build.js` 的 fork（`MV_PLATFORM="dsh"`、`MV_RUNTIME="webview"`）。
   上游只改两处（`src/types/platform.ts` 的 `PlatformType`、`src/utils/platform-info.ts` 的
   `PLATFORM_SET`），由 `scripts/patch-vendor.mjs` 幂等施加。
3. 隔离：viewer 跑在 sandbox iframe 里，拿不到 dsh 会话凭证，只能凭一次性 token 读**一个**文件
   及其目录下的资产；token `randomBytes(24)`，绑定路径与 sessionId，可设 TTL，tab 关闭即吊销。
4. 许可：引擎 GPL-3.0-only ⇒ 整个仓库 GPL-3.0-only，上游 attribution 写在 `NOTICE`。
5. 安装形态：从 GitHub 装、安装期不能构建 ⇒ 产物入库（见 0.1.1）。

**交付形态**：host 半边 `lib/index.js`（`/docu-preview` 路由 + token + workspace 路径约束）、
client 半边 `lib/client.js`（React tab，`window.__ModuleLoader__.load`）、viewer 资产
`assets/viewer/`（约 23 MB，含 34 套主题、mermaid、drawio stencils、KaTeX 字体、`_locales`）。

## 已知限制（1.0.0 时点）

- **首屏约 0.8 s**：其中约 650 ms 是解析 3.7 MB 的 `viewer.js`，受引擎单包体积限制；
  拆 bundle 或跨 tab 复用 iframe 都还没做（Chrome 里跨父级移动 iframe 会重载）。
- **`.docx/.xlsx/.pptx` 只给降级提示卡**，不渲染内容；需另装 Office 类插件，卡片会通过
  `candidates()` 自动发现并转交。
- **peer 依赖由 dsh profile 提供**：`@deepseek-ai/cordis`（`~4.0.5`）与
  `@deepseek-ai/dsh-tools`（`0.2.1-rc.5`）不内联，必须与宿主同一实例；本地 clone / overlay 下
  缺它们会 import 失败。
- 只读文本：`maxPreviewBytes`（默认 8 MiB）以上直接 413，超长文件不分页。
- 相对资源限定在 workspace 根内（realpath 校验），根外引用 403 而非渲染失败。
- `.csv/.tsv` 走高亮代码视图，不是表格视图；主题只映射 `vscode` / `vscode-dark`
  （其它 34 套可用 `themeId` 指定）。
- 滚动行号只记在客户端内存，插件重载 / dsh 重启后不保留。
