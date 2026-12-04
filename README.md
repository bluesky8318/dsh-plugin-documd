# dsh-plugin-zn-documd

[![version](https://img.shields.io/badge/version-2.0.0-blue.svg)](CHANGELOG.md)
[![dsh](https://img.shields.io/badge/dsh-%3E%3D0.2.1--rc.5-informational.svg)](README.md#版本兼容务必看)
[![license](https://img.shields.io/badge/license-GPL--3.0--only-green.svg)](README.md#许可)

在 DeepSeek Harness（dsh）**右侧栏**或**会话视图区域**预览 Markdown、代码与图表：用 [docu.md](https://docu.md/)
的渲染引擎（`markdown-viewer` v6.0.0）渲染，文件内容由本插件宿主半边同源提供，viewer 运行在沙箱 iframe 里。
渲染位置由配置 `surface` 决定（`sidebar` 右侧栏标签页 / `conversation` 会话顶部的「文档」视图），两种都支持。

English summary: a file preview plugin for DeepSeek Harness, rendering Markdown / code / diagrams with the
docu.md engine inside a sandboxed iframe served same-origin by the plugin's own host half. Pick the surface
in the plugin settings (settings → plugins → Zn docu.md Preview, or the "渲染位置" toggle in the view): a "Document"
view inside the conversation area (`conversation`, default) or right-sidebar tabs (`sidebar`).
GPL-3.0-only, because the engine is GPL-3.0-only.

## 当前状态

| 项目 | 结论 |
| --- | --- |
| **2.0.0**（当前正式版） | ✅ 包名与仓库改为 `dsh-plugin-zn-documd`，中文显示名改为「Zn docu.md 预览」、英文改为「Zn docu.md Preview」；保留 `/docu-preview`、既有 kind 与 localStorage 键，升级不会丢失预览偏好和最近打开记录。旧包需卸载后安装新包，并迁移自定义配置，详见 CHANGELOG |
| 1.1.0 | ✅ ① 版本协议改为 `engines.dsh: ">=0.2.1-rc.5"`，不再钉死 `dsh-tools` 精确版本，新版 dsh（含 0.2.2-rc.5）可直接安装；② 新增 `surface: conversation`：在会话视图区域渲染（会话顶部多一个「文档」视图），右侧栏方式保留，默认走会话视图；③ 新增设置卡片（设置 → 插件 → docu.md，2.0.0 起为「Zn docu.md 预览」）、视图/标签页里的「渲染位置」开关、better-sidebar 文件树右键「用 docu.md 阅读」；④ 「一次打开只响应一个」：文件点击先经过打开入口的判断，轮到 docu.md 时右侧栏不再开标签页；⑤ 点文件自动切到「文档」视图（按 chip 的 DOM 桥，找不到 chip 退回右侧栏）；⑥ 承载重做：一个视图/标签页一个常驻 iframe，换文件原位替换（10–50 ms），首帧占位 + 12 s 看门狗，不再闪白 |
| 1.0.1 | ✅ 修复 better-sidebar editor 档位压制（详见 CHANGELOG）；GUI 双向实测：md → documd viewer、其它格式仍归 editor |
| 1.0.0 | ✅ GUI 全流程手点通过：安装、启动、打开预览、滚动、切换预览方式 |
| 宿主半边（HTTP + token + 路径约束） | ✅ 130 条单测 + 真 `dsh web` HTTP 请求（200/403 有记录） |
| 会话视图（1.1.0） | ✅ 在隔离的 `dsh web` 验证配置（dsh 0.2.2-rc.5 + better-sidebar 0.33.0）里用真实浏览器实测：自动切视图、原位换文档、右侧栏/会话视图互切、右键入口；桌面壳（Electron）无法由 agent 登录，靠客户端轨迹（`/api/client-log`）与用户反馈 |
| workspace 路径解析（0.1.5 修复） | ✅ 已实测：session 地址（中文/空格）200、absolute 地址 200、workspace 外 403 |
| 滚动（0.1.6 修复） | ✅ dev harness 600px 容器实测可滚到底、滚动行回传；GUI 手点确认长文档可滚 |
| 打开耗时（0.1.6） | ✅ dev harness 实测：中等 md 首屏 2205.8 ms → 827 ms（其中渲染 1604.9 → 135 ms） |
| viewer 静态产物 | ✅ 已构建并**提交**在 `assets/viewer/`（34 套主题、mermaid、KaTeX 字体、_locales） |
| viewer 渲染 Markdown/代码/Mermaid/KaTeX/相对图片 | ✅ 裸浏览器 + GUI 实测通（截图见 [docs/dev-harness-render.png](docs/dev-harness-render.png)） |
| 客户端 tab 注册（`sidebarRightTabs` + `sidebar.right.pane.tab`） | ✅ GUI 实测通过 |
| 降级链（PDF/图片内嵌、Office 卡片 + 其它 viewer 挂载点） | ✅ GUI 实测通过 |
| 安装时零构建（`pnpm add github:…#sha` 不跑脚本） | ✅ 实测：无任何安装期脚本，`lib/` 与 `assets/viewer/` 随包分发 |
| host 半边在「无 node_modules 的本地 clone」下可 import | ✅ 实测：0.1.3 起所有运行时依赖已内联，`lib/index.js` 只剩 `node:*` import |
| `github:` 安装（pnpm 会递归初始化 submodule） | ✅ 0.1.4 起仓库无 `.gitmodules`，安装不再触发上游引擎的 SSH submodule 拉取 |
| dsh 兼容闸门（`engines.dsh: ">=0.2.1-rc.5"`） | ✅ 用 dsh 自带 `evaluatePluginCompatibility` 判定：0.2.1-rc.5 / 0.2.2-rc.5 均通过；`package.json` 无 `@deepseek-ai/dsh-*` 精确钉死的 peer |

> 1.0.0 是在 GUI 里手点验收后发布的。仍然存在的边界（0.8 s 首屏、Office 降级卡、
> 滚动位置记忆）见 [已知限制](#已知限制)。逐版本的演进见 [CHANGELOG.md](CHANGELOG.md)。

## 0.1.6 修了什么：打开慢 & 不能滚动

**不能滚动**：引擎自己滚的是 `#markdown-wrapper`（`element.ts` 里
`target.closest('#markdown-wrapper')`），而 0.1.5 的 iframe 文档只有 `#docu-preview-root`，
引擎只好退到 `#markdown-content`——它没有高度也没有 `overflow`，于是 `body` 的
`overflow: hidden` 把超出一屏的内容全部裁掉，滚动条自然不存在。
0.1.6 在 iframe 文档里补回 `#markdown-wrapper`（`height:100%; overflow-y:auto; margin:0`），
让滚动发生在 iframe 内；宿主侧 `.dm-pane` 为 `overflow:hidden`、`.dm-frame` 为
`flex:1 1 auto; min-height:0; height:100%`，保证 frame 能被压缩、不会被裁。

**打开慢**：两处放大点，都是实测出来的。

1. **1.5 s 空白等待**：`element.ts` 首次显示前会轮询等 `#mv-content-styles` 与
   `#theme-dynamic-style` 出现，上限 1500 ms。Chrome 扩展宿主会自己注入这两个标签，
   本插件直接 `<link>` 整份 `styles.css`，两个标签永远不出现 → 每次首屏都白等满 1500 ms。
   0.1.6 在 boot 阶段就 `loadAndApplyTheme()`（顺带写出 `#theme-dynamic-style`），并在
   `index.html` 里放一个空的 `<style id="mv-content-styles">` 占位。渲染 1604.9 → 135 ms。
2. **资产每次重下**：静态资源原来是 `max-age=300` 且 `resource.fetch` 用
   `cache: 'no-cache'`，每次开 tab 都要重新校验/下载 3.7 MB 的 `viewer.js`。
   0.1.6 引入版本化路径 `/docu-preview/viewer/<版本>/…`（该子树 `immutable` 长缓存 + `ETag`/`304`），
   客户端改为**先拿到 token 就建 iframe**、正文并行读取，并在插件激活时 preload
   `viewer.js`/`styles.css`。实测同一份文档第二次打开：viewer 资源网络字节 **0**。

`debug: true` 时 `GET /docu-preview/api/diagnostics?address=…` 会带上
`metrics`（每次打开的分段耗时），客户端每渲染完成一次就 `POST /docu-preview/api/metrics`。
客户端的每一步决定（注册成败、打开被谁接住、转交、渲染状态、错误）还会 `POST /docu-preview/api/client-log`，
`debug: true` 时 `GET` 同一路径读回最近 400 条——"白屏 / 点击没反应"这类只在 GUI 里出现的问题，
先看这里。


## 0.1.5 修了什么：`no such file in the workspace`

**根因**：dsh 对 workspace 内的文件给出的是 `dsh-resource://file/session/<sid>/<相对路径>`
（session 作用域 + 相对路径）。0.1.4 的 `WorkspacePaths.roots()` 在 `workspaceRoot` 配置留空时
回退到 `process.cwd()`——而桌面版 dsh 的进程 cwd 是应用/用户目录，不是会话的工作区，于是
`docs/a.md` 被拼到错误目录，`realpath` 全部失败，最终抛 `no such file in the workspace`。

**0.1.5 的解析顺序**（与 dsh 官方 workspace 文件服务一致）：

1. `session` 作用域 → `ctx.sessions.get(sessionId)?.header.cwd`（会话真实工作区，加上会话当前
   的工作目录）；
2. 取不到 → 该会话持久化的 `header.cwd`，再取不到 → `ctx.sandboxPolicy.workspaceRoot`；
3. 再取不到 → 配置里的 `workspaceRoot`（`;` / `,` 分隔多根），最后才回退 `process.cwd()`。

**1.1.0 补的第二条规则**：不带会话的地址（`dsh-resource://file/absolute/…`）由**请求方所在的会话**担保——
tab / 会话视图在 `POST /api/session` 里带上自己的 `sessionId`，宿主半边就用那个会话的工作区去核对；
没有会话时只认**当前打开着的**工作区（所有活动会话的 cwd + `sandboxPolicy.workspaceRoot`）。
1.1.0 之前这类地址一律按 `process.cwd()`（桌面版是 profile 目录）核对，于是文件树右键、视图里输入
绝对路径、对话里的绝对路径链接都报 `path escapes the workspace root`。被拒绝时错误里会列出当前允许的目录。
现在文件树动作和路径输入框生成的是 `…/file/session/<sid>/<绝对路径>`（官方语法），直接走第 1 条。

**等价路径规则**（不再用字符串前缀比较）：

- 相对路径按每个根 `path.resolve`；正/反斜杠都接受；`.` / `..` 先归一化再判断；
- 每个候选同时收集 `path.resolve(root)` 与 `fs.realpath(root)`（junction / symlink 下的真实根）；
- 候选文件先 `fs.realpath`，**失败时回退到归一化路径**（文件不存在也要能给出 404 而不是误判越权）；
- 包含性用 `path.relative(root, target)` 判断，Windows 盘符大小写不敏感；
- 归一化后仍不在任何根内 → **403 `outside_workspace`**，围栏保留。

`debug: true` 时可 `GET /docu-preview/api/diagnostics?address=…` 看到真实输入：原始 URI、
解码后的 path、命中的 roots、每个候选的 `candidate/realPath/stat/contained/fallback`。


## 安装（安装时零构建）

`lib/`（宿主 `lib/index.js` + 客户端 `lib/client.js`）和 `assets/viewer/`（约 23 MB 离线 viewer）都**已提交**，
`package.json` 里**没有任何安装期脚本**（无 `prepare` / `preinstall` / `install` / `postinstall`）。
因此 pnpm / npm 从 GitHub 装这个包时**不需要执行构建**，也不会触发
`ERR_PNPM_GIT_DEP_PREPARE_NOT_ALLOWED`。

```sh
# desktop profile（报错里出现的 profile 就走这个）
dsh plugin --profile desktop add github:bluesky8318/dsh-plugin-zn-documd#v2.0.0

# web profile 同理
dsh plugin --profile web add github:bluesky8318/dsh-plugin-zn-documd#v2.0.0

dsh                    # 起 GUI
```

> **从 1.x 升级**：2.0.0 将包名与 Cordis 配置 id 改为 `dsh-plugin-zn-documd`，旧配置不会自动迁移。
> 先记录旧设置卡片中的自定义值，再执行 `dsh plugin --profile <name> remove dsh-plugin-documd` 和上面的安装命令；
> 随后在新设置卡片中手动恢复原 `mode` / `surface` / `priority` 等自定义值；配置键不变，例如
> `auto / conversation / extension` 在新卡片中仍选同一组值。预览路由、kind 与 localStorage 键保持不变，
> 最近打开记录和「打开方式」选择不会因改名清空。详见 [2.0.0 CHANGELOG](CHANGELOG.md)。

装好后有三个入口，任何一个都能打开文档：

1. **会话顶部的「文档」视图**（1.1.0；默认的 `surface: conversation` 下才有）——切过去后可以
   输入路径、点「最近打开」，或直接点会话里的文件链接；
2. **文件树右键 → 「用 docu.md 阅读」**（装了 `dsh-better-sidebar` 时出现）；
3. **预览界面的「打开方式」下拉里选 `docu.md`**（官方文本预览的工具条）。

这些入口里的 **docu.md 指渲染引擎**，所以保留引擎名；插件列表、设置卡片和设置跳转提示使用新的
「Zn docu.md 预览 / Zn docu.md Preview」品牌名。两者不是漏改，也不是两个插件。

> 默认 `mode: manual`：点文件仍由官方预览 / 其它插件接管。想让**点文件直接出 docu.md**：
> 打开 **设置 → 插件 → Zn docu.md 预览**，把「文件点击由谁打开」改成 `auto`、档位改成 `extension`
> （装了 `dsh-better-sidebar` 时必须 `extension`，见 1.0.1 CHANGELOG），保存即可，不用重启；
> 等价的手写配置是在 profile 的 `cordis.patch.yml` 加
> `- id: dsh-plugin-zn-documd / config: { mode: auto, priority: extension }`。
>
> **渲染位置**（右侧栏 / 会话视图）在同一个设置卡片里改，也可以直接点「文档」视图或 docu.md
> 标签页工具条上的「渲染位置」开关，见 [渲染位置](#渲染位置右侧栏--会话视图110)。

`#v2.0.0` 是 tag，也可以钉提交：`github:bluesky8318/dsh-plugin-zn-documd#<sha>`（
v2.0.0 对应提交见 [Releases](https://github.com/bluesky8318/dsh-plugin-zn-documd/releases/tag/v2.0.0) 或
`git rev-list -n1 v2.0.0`）。

> **仓库里没有 git submodule（0.1.4 起）。** pnpm 装 git 依赖时会执行
> `git submodule update --init --recursive`，而上游引擎自己的嵌套 submodule 用的是 SSH URL，
> 在没有 SSH key 的机器上必然失败（表现为 `Permission denied (publickey)`）。所以
> `vendor/markdown-viewer/` 改为**不入库、不作为 submodule**，只给「重建 viewer 资产」的开发者用：
> 运行路径完全不读它（宿主只从 `assets/viewer/` 取静态文件）。
>
> 需要重建 viewer 时：`npm run vendor:install`（按 `scripts/vendor-install.mjs` 里钉死的 SHA 下载 tarball、
> 解包、装依赖并打 dsh patch）；缺 vendor 时构建脚本会直接报错并给出这条命令，不会静默产出半成品。

本地开发（要重新生成 `lib/` 与 `assets/viewer/`）：

```sh
npm install
npm run vendor:install          # 仅重建 viewer 需要：下载引擎 + 装依赖 + 打 dsh patch
npm run build:release           # tsdown → lib/，并校验 assets/viewer/ 完整性
```

**兜底**：如果你的 profile 因为别的依赖（不是本包）仍然报 allowBuilds，按提示在 profile 的
`pnpm-workspace.yaml` 里加：

```yaml
allowBuilds:
  dsh-plugin-zn-documd: true
```

但 0.1.1 起本包没有任何安装期脚本，正常情况下**不需要**这一项。

装好后在会话里点文件链接（`dsh-resource://file/session/<sid>/<path>`）。**默认 `mode: manual`：
本插件不抢文件点击**，官方预览保持默认；从上面三个入口打开才用本插件渲染（见下节）。
想让它自动接管，把 `mode` 调成 `auto`。
渲染位置默认是**会话视图**（`surface: conversation`，1.1.0）；想固定在右侧栏，把 `surface` 调成 `sidebar`，
这时会话顶部不再出现「文档」视图，只保留右侧栏标签页。

## 支持的文件类型

> 下表是 `mode: auto`（本插件参与 tab 竞争）时的行为。默认 `mode: manual` 下：`docu.md` 只以
> `fallback` 档注册（点名打开时才用，不参与点击竞争），`documd-native` 不注册，
> `documd-unsupported` 仍是 `builtin`；官方「打开方式」里的 `docu.md` 文本渲染入口保留。
> `documd-native` / `documd-unsupported` 两类在任何 surface 下都只出现在右侧栏。

| 类型 | kind | 行为 |
| --- | --- | --- |
| `.md` `.markdown` | `documd` | docu.md 渲染（GFM、代码高亮、Mermaid/drawio/vega、KaTeX） |
| 代码：`.ts .tsx .js .py .go .rs .java .vue .html .css .json .yaml .toml .sh …` | `documd` | 代码阅读视图（按扩展名套语言） |
| 图表源文件：`.mmd .mermaid .puml .plantuml .vega .vl .dot .gv .drawio .canvas .echarts …` | `documd` | 包成对应渲染类型 |
| `.pdf` | `documd-native` | 内嵌 iframe + 「在新标签打开」 |
| 图片：`.png .jpg .jpeg .gif .webp .avif .bmp .ico .svg` | `documd-native` | `<img>` 直接显示 |
| `.docx .xlsx .pptx .epub .zip .exe .mp3 .mp4 .ttf …` | `documd-unsupported` | 明确提示卡（不静默失败），并列出其它插件可用的 viewer |
| 其它未列出的扩展名 | —（不声明） | 回落到 dsh 官方文本预览（`priority: fallback`） |

扩展名清单在 [src/shared/contract.ts](src/shared/contract.ts)；代码扩展名与上游
`src/utils/extension-categories.ts` 的 `EXT_LANG_MAP` 镜像，升级 vendor 时需对照。

## 预览方式切换（0.1.5）

dsh 的 tab 竞争规则（来自 asar 内 `sidebar-right` 实现）：

- `priority` 是三档：`extension`(3) > `builtin`(2) > `fallback`(1)。官方文本预览是 `fallback`；
  同档内按匹配 pattern 的**字符串长度降序**，再按注册顺序；
- `canOpen(address)` 为假时该 tab 不参与；
- **同一种 `kind` 只能有一个定义在 force**（两个 `extension` 同 kind 会被判为 wiring 错误）；
- `ctx.sidebarRightTabs.candidates(address)` 返回按优先级排好的候选；
  `ctx.sidebarRight.openResource(address, { kind, replaceTab })` 可以在**运行时**按 kind
  重开，并替换当前 tab——所以切换不需要重启。

本插件的策略：

| 配置 | 默认值 | 含义 |
| --- | --- | --- |
| `mode` | `manual` | `manual`：不 claim 文本/PDF/图片的右侧栏 tab，只把本插件注册进官方 `documentPreviews`（「打开方式」下拉），并保留 `builtin` 的 unsupported 提示卡（只有没有更高优先级渲染方时才出现）；`auto`：按 `priority` claim tab，能和官方预览“抢”；`off`：完全不注册任何 tab / 下拉项 / 视图。例外：`manual` 下 `docu.md` 仍以 `fallback` 档注册，所以点名打开它的入口（文件树右键、「文档」视图、`auto` 之外）都能用，但不参与点击竞争 |
| `surface` | `conversation` | 渲染位置（1.1.0）：`conversation` 会话顶部的「文档」视图正在显示时，打开的文档直接在视图里渲染，右侧栏不开标签页；`sidebar` 始终在右侧栏标签页里渲染，并且**不注册**「文档」视图。详见 [渲染位置](#渲染位置右侧栏--会话视图110) |
| `priority` | `builtin` | `auto` 模式下本插件声明的档位：`extension` / `builtin` / `fallback`。默认 `builtin` **低于**自己声明的 `extension`，保证不会无条件压过未来安装的 `dsh-docx` / `dsh-pptx` 等 |
| `rememberChoice` | `true` | 在 tab 顶部的「预览方式」下拉里切换后，按**扩展名**记到 `localStorage`；下次打开同类文件直接使用上次选择（`恢复默认` 清除） |
| `debug` | `false` | 打开 `/api/diagnostics`、`/api/client-log` 读回与解析日志（排障用，平时别开） |

切换入口有五处，互相一致：

1. **会话顶部的「文档」视图**（`conversation.view`，id `documd`）——`mode` 不是 `off` 且
   `surface: conversation` 时才有；
   视图里可以输入路径 / 点最近打开；工具条上的「在右侧栏打开」= `openResource(address, { kind: 'documd' })`；
2. **文件树右键「用 docu.md 阅读」**（`dsh-better-sidebar` 的 `registerFileAction`，装了才出现）——
   同样是点名 `kind: 'documd'`，所以 `manual` 下也能用；
3. **官方「打开方式」下拉**（`ctx.documentPreviews`，本插件注册 id `dsh-plugin-zn-documd/viewer`，
   `priority: 'builtin'`）——覆盖文本类可渲染扩展名；官方 markdown 预览先注册，所以默认仍是官方；
4. **本插件 tab 顶部工具条**——列出 `candidates()` 里除自己以外的所有渲染方，
   选中即 `openResource(address, { kind, replaceTab: 当前 tab })`；
5. **unsupported 提示卡**（`.docx/.xlsx/...`）——卡片上的按钮就是同一个 `candidates()` 候选列表，
   将来装了 Office 类插件会自动出现并可直接转交。

> 限制（不假装）：官方 `documentPreviews` 只处理 `loading: 'text-pages'` 的文本内容，内嵌图片、
> PDF 仍走本插件自己的 native tab 或 dsh 工具栏的「用系统程序打开」；`off` 需要重载插件/重启 dsh 生效。

### 渲染位置：右侧栏 / 会话视图（1.1.0）

```yaml
# profile 的 cordis.patch.yml（也可以不改文件：设置 → 插件 → Zn docu.md 预览，或视图/标签页里的「渲染位置」开关）
- id: dsh-plugin-zn-documd
  config:
    mode: auto              # 点文件直接出 docu.md（manual 则从入口打开）
    surface: conversation   # 默认；sidebar = 始终在右侧栏，且不注册「文档」视图
```

「文档」视图只在 `mode` 不是 `off` **且** `surface: conversation` 时注册在会话顶部（「对话」等视图旁边），
宽度和会话区一致；改成 `sidebar` 它就从顶部消失，不占位置。
`surface` 决定**视图是否存在**和**打开文件时落在哪里**，随时可切（改设置卡片或点开关即时生效，不用重启；
右侧栏标签页的工具条上也有这个开关，所以关掉视图后还能再打开）：

| `surface` | 行为 |
| --- | --- |
| `conversation`（默认） | 点文件 → **自动切到「文档」视图**，文档在视图里渲染，右侧栏**不开标签页**（同一个文件已有的 docu.md 标签页会顺手关掉）。只有 chip 不在屏幕上时（还没发过消息的新会话、chip 被折叠进 More 菜单）才退回右侧栏开标签页，并给一行提示；之后手动切到「文档」视图，会显示最近打开的文档并收起只是"镜像"它的标签页。 |
| `sidebar` | 和 1.0.x 一样：点文件 → 右侧栏开 docu.md 标签页；会话顶部没有「文档」视图。 |

**一次打开只响应一个。** 文件树点击、聊天里的文件链接、工具行的行号都走 dsh 同一个入口
（`sidebarRight.openResource` / `openResourceIn` / `tab.actions.openResource`）。本插件在这个入口上先判断：
轮到 docu.md（`priority` 排第一，或入口点名了 `kind: 'documd'`）**且** `surface: conversation` → 文档交给
「文档」视图；视图还不是当前视图时，先替你按一下顶部的「文档」chip（见下）。其余情况（`surface: sidebar`、
别的插件排在前面、你点了**在右侧栏打开**、chip 不在屏幕上）原样交给宿主，在右侧栏开标签页。所以在 docu 里，
一个文件要么在右侧栏、要么在文档视图，不会两边同时响应。

**承载方式：一个视图（或标签页）只有一个 iframe。** 第一份文档启动查看器（约 0.6–0.9 s，期间盖一层随主题的
占位，不会露出白屏）；之后的文件直接在同一帧里原位替换（约 10–50 ms，不重载、不闪白）。每份文档带自己的
读取 token，帧里的查看器切换到新 token 再解析相对图片。某次渲染 12 s 内没有回执，会显示"没有在规定时间内
完成渲染"的卡片，点重试重建这一帧；查看器自身报错也走这张卡片，而不是白屏。视图高度 = 会话视口 − 输入区，
输入框始终露在视图下面。

要点：

- **自动切到「文档」视图**：dsh 0.2.2 没有给插件提供切换视图的 API——官方文档写明 View 选择只有两条路：
  用户点顶部 chip / More 菜单里的 `onOpen(id)`，以及启动时读回按会话持久化的偏好。所以这里做了一层很小的
  DOM 桥：打开前在 `data-conversation-tabs` 里按标题找「文档」chip，找到了就替用户按一下（找到但已是当前
  视图则不动）；找不到（新会话没有视图区、chip 被折叠进 More 菜单）就退回右侧栏，不硬切。chip 的标记属性
  或结构将来变了，桥会安静地失效，行为回到"落在右侧栏 + 提示"。
- 从「文档」视图工具条点**在右侧栏打开**，这个文件固定在右侧栏（"钉住"），视图切回来也不会收起它，
  同一个文件之后再点也仍然去右侧栏，直到那个标签页被关掉。
- 「文档」视图自带工具条：**打开方式**下拉、**渲染位置**开关、**在右侧栏打开**、刷新、关闭；没有文档时
  给出**路径输入框**、**最近打开**列表和同一个「渲染位置」开关。「最近打开」按会话保存在 localStorage（最多 20 条）。
- **打开方式**（视图和右侧栏标签页都有）：列出对当前文件登记过的其它渲染方——其它插件的（如
  `dsh-better-sidebar` 的编辑器）和官方的文本预览——选哪个就把这个文件交给谁，在右侧栏打开；
  开了「按扩展名记住选择」时，以后同类文件点击也直接用它（下拉旁的「恢复默认」清除）。
- PDF/图片（native）与 Office 提示卡（unsupported）始终只在右侧栏，不转交。
- 新会话（还没发过消息）宿主不渲染任何视图区，「文档」chip 要等会话有了内容才会显示视图。

### 彻底关掉本插件

1. 最彻底：`dsh plugin --profile <name> remove dsh-plugin-zn-documd`（或从 profile 的 bundles 里删掉）；
2. 只停用渲染：在 profile 的 `cordis.patch.yml`（或 settings 面板）把本行配置改成
   ```yaml
   - id: dsh-plugin-zn-documd
     name: dsh-plugin-zn-documd
     config:
       mode: off
   ```
   默认是 `manual`（本来就不抢 tab）；改成 `off` 后连「打开方式」里的 `docu.md` 也不再出现。
   配置是 volatile 引用，改完后重新加载插件/重启 dsh 生效。

## 架构

```
浏览器（dsh client 半边）
  ctx.sidebarRightTabs.register({id, kind, patterns, priority:<配置档位>, title, canOpen})
  ctx.slots.register('sidebar.right.pane.tab', {key: <id>, locale, inject}) → React 组件
  ctx.documentPreviews.register({ id:'dsh-plugin-zn-documd/viewer', priority:'builtin', extensions })
  （mode ≠ off 且 surface: conversation；改 surface 时单独注册/注销，不动其它注册）
  ctx.slots.register('conversation.view', { id:'documd', order:30, label:() => t('view.title') }) → 「文档」视图
  ctx.slots.register('plugins.bundle.config', { key:'dsh-plugin-zn-documd' })  → 设置 → 插件 → Zn docu.md 预览 卡片
  ctx.get('betterSidebar').registerFileAction({ id:'dsh-plugin-zn-documd:read' })  → 文件树右键（可选）
        │  POST /docu-preview/api/session   （地址 + 所在会话 sessionId → 一次性 token + 分类 + 主题）
        │  GET  /docu-preview/api/file      （按 token 读文本）
        ▼
  <iframe src="/docu-preview/viewer/index.html?token=…&theme=…">
        │  VIEWER_READY / VIEWER_RENDERED / VIEWER_SCROLL_LINE_CHANGED
        │  WORKSPACE_NAVIGATE / OPEN_URL / VIEWER_ERROR / EXPORT_RESULT
        ▼
宿主（Cordis 插件，ctx.webServer 同源挂载 /docu-preview）
  GET  /viewer/*               静态 viewer（assets/viewer）
  GET  /api/options            当前 mode / surface / priority / rememberChoice
  GET  /api/diagnostics        仅 debug:true，回显 URI→path→roots→trace
  POST /api/client-log         客户端轨迹事件（环形缓冲，仅同源）
  GET  /api/client-log         仅 debug:true，读回客户端轨迹
  POST /api/session            签发 token（校验 Origin、workspace realpath、大小上限）
  GET  /api/file               读文本
  GET  /api/asset[?path=]      二进制 / 相对图片（Range 206）
  GET  /api/theme?dark=0|1     vscode / vscode-dark
```

关键约束：

- **workspace 约束**按地址作用域取根：session 地址用该会话的工作区（`header.cwd` + 当前工作目录 →
  持久化的 `header.cwd` → `sandboxPolicy.workspaceRoot` → 配置根 → `process.cwd()`）；不带会话的地址用
  请求里带的 `sessionId` 的工作区，没有则用所有活动会话的工作区 + 部署默认根。对「归一化路径 +
  realpath」双重包含性检查；盘符大小写不敏感，realpath 失败回退归一化路径；越权返回 403，响应里带
  `roots`（当前允许的目录）。多根用 `;` 或 `,` 分隔。
- **一次性 token**：`randomBytes(24)`，绑定一个文档路径与授权它的作用域（会话 + scope），后续
  `/api/file`、`/api/asset` 用同一组根复核；`tokenTtlMs` 过期，tab 关闭即 `DELETE`。
  viewer 拿不到会话凭证，只能读这一个文件及其目录下的资产。
- **同源**：浏览器半边与 iframe 都在 dsh web 源上，不写 CORS 头；跨站 POST 被 Origin 检查拒绝。
- **主题**：客户端从 `data-theme`/class/背景亮度/`matchMedia` 探测明暗，经 `/api/theme` 映射成
  `vscode` / `vscode-dark`，用 `SYNC_HOST_UI` 推给 viewer；变化（属性变动或系统主题切换）实时同步。
- **滚动**：viewer 冒泡 `scrolllinechange` → `VIEWER_SCROLL_LINE_CHANGED` → 客户端按地址记住行号，
  重开同一文件时用 `OPEN_DOCUMENT.targetLine` 恢复。
- **不抢默认**：默认 `mode: manual` 把 `docu.md` 以 `fallback` 档注册（只被点名，不赢点击）并注册
  `documentPreviews`（官方「打开方式」下拉）；`auto` 才按配置 `priority` claim tab（不再硬编码 `extension`）；
  unsupported 卡通过 `ctx.sidebarRightTabs.candidates(address)` 发现其它插件声明的 kind，并
  `ctx.sidebarRight.openResource(address, {kind, replaceTab})` 转交——这就是预留的
  `dsh-docx` / `dsh-pptx` / `dsh-opensheet-sidebar` 接口。

## 开发

```sh
npm install
npm run vendor:install       # 仅重建 viewer 需要：按 SHA 下载上游引擎 + 装依赖 + 打两处 dsh patch
npm run typecheck           # tsc --noEmit（src + tests）
npm run test:unit           # vitest：契约解析 / workspace 约束 / token / 真 HTTP 路由
npm run build:release       # tsdown → lib/（提交），并校验安装可用性与 assets/viewer/ 完整性
npm run check:packaging     # 只校验「安装时零构建」契约（无安装期脚本 + lib/assets 齐全）
npm run build:viewer        # 重建 assets/viewer（约 23 MB，需要 vendor 与 esbuild）
npm run build:viewer:check  # 只校验产物完整性，不重建
```

### 发版流程（1.0.0 起的固定动作）

1. **同步版本号**（三处，缺一处会失败）：`package.json`、`package-lock.json`（顶层与 `packages[""]`）、
   `src/shared/contract.ts` 的 `ASSET_VERSION`。资产路径 `/docu-preview/viewer/<ASSET_VERSION>/`
   与客户端 preload 都从它派生，`tests/assets.spec.ts` 会断言它与 `package.json` 一致。
2. **四道门全绿**（任一失败就停）：
   ```sh
   npm run typecheck
   npm run build            # 必须重建 lib/：ASSET_VERSION 会被编译进 lib/index.js / lib/client.js
   npm run check:packaging  # 无安装期脚本 + lib/ 与 assets/viewer/ 齐全 + 无未内联裸依赖
   npm run test:unit        # vitest 全量
   ```
3. 提交源码 **加上 `lib/` 与 `assets/viewer/` 构建产物**（「安装时零构建」依赖它们入库）。
4. `git tag -a v<版本> -m "<一句话说明>"`（annotated；不要复用旧 tag）。
5. `git push origin main --tags`。
6. `gh release create v<版本> --title "…" --notes-file <notes>`（不传二进制），然后复核对齐：
   远端 tag 的 commit、Release 页面、以及用该 tag 的 codeload tarball 确认
   `lib/{index,client}.js`、`assets/viewer/{index.html,viewer.js,styles.css}` 都在且 `package.json`
   无 `install`/`postinstall`。

**裸浏览器验证 viewer**（不需要 dsh）：

```sh
npm run build && npm run build:viewer
npm run dev:viewer          # http://127.0.0.1:4318
```

`dev/serve-viewer.mjs` 用桩 Cordis 上下文加载**构建后的** `lib/index.js`，把真实的
`/docu-preview` handler 挂到本地 http 上；`dev/harness.html` 扮演客户端：签发 token → 读文件 →
建 iframe → `VIEWER_READY` 后下发 `OPEN_DOCUMENT`。样例是 `dev/sample/demo.md`
（标题/表格/代码/Mermaid/KaTeX/相对图片）。截图：`docs/dev-harness-render.png`。

**在 dsh 里调宿主半边**（overlay 只加载 host 半边）：

```sh
# 把 dev/cordis.yml 里的 name 改成你机器上的绝对路径，且必须是 file:// URL
pnpm dsh web --patch /absolute/path/to/dsh-plugin-zn-documd/dev/cordis.yml
```

要测浏览器半边（tab 注册），必须把包装进 profile（client-modules 按包名发现 `dsh.client`）。

## 目录结构

```
src/
  index.ts              宿主插件入口：Config(Schemastery, volatile) + ctx.webServer 挂 /docu-preview
  shared/contract.ts    路由/地址解析/扩展名分类/主题（host 与 client 共用，无 node: 依赖）
  host/paths.ts         workspace realpath 约束、MIME、Range
  host/tokens.ts        一次性 token 表
  host/routes.ts        /viewer/*、/api/{options,diagnostics,session,file,asset,theme}
  client/index.ts       inject slots/locale/sidebarRightTabs/sidebarRight/documentPreviews；注册字典 + 样式 + tab
  client/registration.ts  按 mode/priority 纯函数规划注册；三个定义 + 三个 pane.tab 体
  client/options.ts     读取 /api/options（mode/priority/rememberChoice）
  client/preferences.ts localStorage 按扩展名记住「预览方式」选择
  client/preview-tab.tsx  iframe + postMessage 桥 + 顶部「预览方式」下拉
  client/native-tab.tsx   PDF / 图片内嵌
  client/unsupported-tab.tsx  提示卡 + 其它 viewer 挂载点
viewer/
  build.js              从上游 vscode/build.js fork：MV_PLATFORM="dsh"、MV_RUNTIME="webview"
  src/webview/api-impl.ts        PlatformAPI 的 dsh 实现（走自有 HTTP，不碰 chrome.*）
  src/workspace/viewer-embed.ts  iframe 侧桥 + 渲染器装配
vendor/markdown-viewer/ 上游引擎（不入库，由 `npm run vendor:install` 按 SHA 物化；见 NOTICE）
assets/viewer/          构建产物（已提交）
scripts/                vendor-install / patch-vendor / build-viewer
dev/                    serve-viewer.mjs + harness.html + sample
tests/                  contract.spec.ts / host.spec.ts / policy.spec.ts
```

## 升级 docu.md 引擎

引擎不入库（也**不是** submodule），升级 = 改一处 SHA 再重新物化：

1. 把 `scripts/vendor-install.mjs` 与 `scripts/patch-vendor.mjs` 里的 `VENDOR_SHA` 改成同一个目标提交；
2. `npm run vendor:install -- --force`（重新下载 tarball、装依赖并重打两处 dsh patch；若
   `patch-vendor.mjs` 报“upstream text not found”，说明上游改了那两行，改脚本锚点而**不要**手改 vendor 树）；
3. `npm run build:viewer` 重建产物，核对 `npm run build:viewer:check` 通过；
4. 对照 `EXT_LANG_MAP` 更新 `src/shared/contract.ts` 的 `CODE_EXTENSIONS`，跑 `npm run test:unit`；
5. `git add src/shared/contract.ts assets/viewer` 提交新的构建产物与扩展名清单（**不提交 vendor/**）。

选择「不入库 + 按 SHA 下载」而不是 submodule：上游是 GPL-3.0-only 的独立项目，用 SHA 钉住同样能保证
可重现，且仓库不会因为一次上游改动产生上千文件的 diff；更关键的是 **pnpm 装 git 依赖时会递归
初始化 submodule**，而上游的嵌套 submodule 用 SSH URL，会让所有用户的安装直接失败。
vendor 目录已在 `.gitignore` 里，`check:packaging` 也会在没有 `.gitmodules` 时通过、出现就报错。
唯一代价是 clone 后要多跑一次 `npm run vendor:install`（仅在你需要重建 viewer 时）。

## 版本兼容（务必看）

本插件声明的 dsh 运行时范围：**`engines.dsh: ">=0.2.1-rc.5"`**——下限是它对齐过的版本，**没有上限**。

dsh 安装插件时的兼容判定在 `@deepseek-ai/dsh-app-boot`（`evaluatePluginCompatibility()` →
`unmetRequirements()`），规则是二选一：

- manifest 里有 **`engines.dsh`** → **只看它**：`semver.satisfies(runtimeVersion, range, { includePrerelease: true })`，
  `peerDependencies` 完全不参与；
- 没有 `engines.dsh` → 改看 `peerDependencies` 里以 `@deepseek-ai/dsh` / `@deepseek-ai/dsh-` 开头的项。

```json
"engines": { "dsh": ">=0.2.1-rc.5" },
"peerDependencies": { "@deepseek-ai/cordis": ">=4.0.5" }   // 不参与闸门判定
```

**为什么不再钉精确版本**（1.0.x 用 `@deepseek-ai/dsh-tools: 0.2.1-rc.5` 当闸门，dsh 升到 0.2.2 就装不上）：
那个 peer 从来没被 import 过，纯粹借它触发闸门；而本插件用到的宿主面（`webServer.register`、
`sidebarRightTabs` / `sidebarRight` / `documentPreviews`、`slots` 的 `sidebar.right.pane.tab` /
`sidebar.right.tab.document` / `conversation.view`）都是公开的稳定接口，预发布版之间也没有变过，
所以用 `engines.dsh` 开放范围是准确的声明：**下限**代表「已验证过能跑」，**不设上限**代表
「没有用任何独特的 / 未公开的 API」。`includePrerelease: true` 让 `0.2.2-rc.5` 这类预发布版也能被
`>=` 范围命中。

`@deepseek-ai/cordis` 的 peer 放宽为 `>=4.0.5`（0.2.1-rc.5 带 4.0.5，0.2.2-rc.5 带 4.1.0，都满足）。
`@deepseek-ai/dsh-host-webserver` 的服务名历史：`0.0.1-rc.1` 叫 `httpServer`，`0.1.x` 起叫 `webServer`
（本插件 0.1.2 起用 `webServer`，这也是下限取 `0.2.1-rc.5` 的原因之一）。

> `workspace:` 写在 `engines.dsh` 里会被判为不兼容，别这么写。

### 升级 dsh 时要一起改哪里

1. `package.json`：`devDependencies` 里的 `@deepseek-ai/dsh-*` 全部改到新版 dsh 自带的版本
   （`dsh-client-locale`、`dsh-client-ui-conversation`、`dsh-client-ui-plugin-manager`、
   `dsh-client-ui-renderer`、`dsh-client-ui-session`、`dsh-client-ui-sidebar-documentpreview`、
   `dsh-client-ui-sidebar-right`、`dsh-client-ui-slots`、`dsh-client-store`、`dsh-host-webserver`、
   `dsh-session`）；`@deepseek-ai/cordis` 跟随 dsh 自己的 peer 声明（当前 `>=4.0.5`）。
   只有在接口**真的**变了、下限需要抬高时才动 `engines.dsh`。
2. 删掉 `node_modules` 与 `package-lock.json` 后 `npm install`（改了 peer 再增量装，npm 会因旧
   lock 报 `ERESOLVE`），然后 `npm run typecheck` 对着**新版 `.d.ts`** 过一遍。
3. `npm run build:release` 重建 `lib/`（「安装时零构建」要求产物随包提交）。
4. 核对这几处契约是否仍成立：`ctx.webServer.register`、`ctx.sidebarRightTabs.register` 与
   `ctx.sidebarRight.openResource` / `hide` / `close` / `openTabs`、`ctx.slots` 的 `sidebar.right.pane.tab`、
   `sidebar.right.tab.document` 与 `conversation.view` 座位、客户端 bundle 的
   `window.__ModuleLoader__.load({ id, factory })`。
5. 最后 bump 插件版本、打**新 tag**（不要复用旧 tag），再按上面命令重装。

## 依赖与打包策略（为什么有的内联、有的不内联）

插件有**两条**加载路径，二者都必须能 import 成功：

| 加载方式 | 有没有 `node_modules` | 说明 |
| --- | --- | --- |
| `dsh plugin add` 装进 profile | 有（pnpm 会把 dependencies 装进 profile） | 正常安装路径 |
| 本地 clone / overlay（`--patch` 指向 `file://` 的 `cordis.patch.yml`） | **通常没有**（只 `git clone`，没跑 `npm install`） | 开发路径，0.1.2 在这里炸过 `ERR_MODULE_NOT_FOUND` |

所以判断标准不是「profile 里能不能解析到」，而是「**没有 node_modules 时能不能解析到**」：

| 包 | 怎么处理 | 理由 |
| --- | --- | --- |
| `@deepseek-ai/cordis` | **peerDependencies（外部）** | 宿主注入，必须与宿主同一实例 |
| `@deepseek-ai/dsh-client-*`、`@deepseek-ai/dsh-host-webserver` | 仅 `import type`（不产生运行时引用） | 类型来源，不进产物 |
| `@deepseek-ai/schemastery` | **内联进 `lib/index.js`**（`deps.alwaysBundle`），版本固定在 devDependencies | 见下 |
| `react` / `react/jsx-runtime`（仅客户端 bundle） | 外部，由浏览器模块表提供 | `__ModuleLoader__` 的 `require` 表里只有这两个 |

**schemastery 为什么内联**：

1. 它是**普通依赖**（官方插件也这么声明，但它们住在宿主自己的 `node_modules` 树里，靠邻接解析）；
   第三方插件装进 profile 时有依赖可装，**本地 clone 没有**——0.1.2 的报错就是这条路径。
2. 内联是安全的：宿主 asar 内是 `3.18.5`，本包 devDependency 也钉 `3.18.5`，内联进去的是**同一份代码**；
   它是纯校验器，cordis 只按 `StandardSchemaV1`（`~standard.validate`）鸭子类型调用，不做 `instanceof`，
   因此不存在「两个实例导致行为不一致」的问题。
3. 相比「声明 peer 让宿主注入」：schemastery 是宿主的**内部依赖**，不是对外暴露的服务，插件的 Node
   解析链看不到 `app.asar` 内部，声明成 peer 只会把同一个错误换成「peer 缺失」。

**守卫**：`npm run check:packaging` 会扫描 `lib/index.js` 与 `lib/client.js` 的所有裸模块引用，
凡是「不是 `node:` 内置、也不是 peerDependencies 里的名字」就直接失败，并提示去
`tsdown.config.ts` 里加 `deps.alwaysBundle`。这条守卫是在 0.1.2 → 0.1.3 修复时加的，能直接复现当年那个 bug。

升级 schemastery 时：只改 `devDependencies` 里的版本（必须与宿主 asar 内的版本一致），
再 `npm run build:release`，确认 `lib/index.js` 里的 `import` 只剩 `node:*`。

## 已知限制

- **首屏约 0.8 s**（dev harness 实测中等 md：2205.8 ms → 827 ms，其中渲染段 1604.9 → 135 ms）。
  剩下的约 650 ms 基本都花在解析 3.7 MB 的 `viewer.js` 上，是引擎单包体积决定的；1.1.0 起同一个视图 /
  标签页内换文件不再重付这笔钱（原位替换，约 10–50 ms），但跨标签页共用一个 iframe 仍未做
  （Chrome 里跨父级移动 iframe 会重载）。
- **`.docx/.xlsx/.pptx` 只给降级提示卡**，不渲染内容。Office 渲染需另装对应插件，卡片上的按钮会
  通过 `candidates()` 自动发现它们并转交。
- **peer 依赖由 dsh profile 提供**：只有 `@deepseek-ai/cordis`（`>=4.0.5`）不内联，必须与宿主同一实例。
  装进 profile 时由 pnpm 解析；本地 clone / overlay（`--patch` 指 `file://`）下缺它会 import 失败。
- **会话视图受宿主约束的三点**：① 官方没有切换视图的 API（README 原文："View 选择规则固定……绝不选择第一个
  已注册 View"），自动切换靠按一下顶部 chip 的 DOM 桥（`view-switch.ts`），chip 不在屏幕上时退回右侧栏；
  ② 还没发过消息的新会话，宿主不渲染任何视图区，「文档」chip 要等会话有内容后才出现；
  ③ 「文档」视图里的 PDF/图片/Office 卡片不转交，它们始终在右侧栏（只有 `docu.md` 渲染的文本类
  文档会转到会话视图）。
- **「一次打开只响应一个」靠包一层 `sidebarRight.openResource` / `openResourceIn`**：dsh 0.2.2 没有"打开前"
  的钩子或事件，所以本插件在 `registerCore` 里给这两个方法套一层自己的函数（`ctx.sidebarRight` 是 cordis
  的 traceable proxy，`defineProperty` / `delete` 会落到服务实例上，所有读取方——其它插件、tab 域、宿主组件——
  看到的都是同一个实例）。如果某个插件在加载时把方法缓存成裸函数再调用，它会绕过这一层，回到
  "标签页转交"的旧路径（右侧栏会闪一下再收起）。插件重载时原样还原。
- **不在任何打开着的工作区里的文件仍然拒绝**（比如在某个会话里去读另一个项目的文件，而那个项目当前
  没有打开的会话）：这是有意的——viewer 的 iframe 与应用同源，workspace 约束是它唯一的读取边界。
  需要时把目录加进插件的 `workspaceRoot`，或在那个项目自己的会话里打开。
- **滚动位置记忆只在同一次客户端会话内有效**：行号按地址记在内存，插件重载或 dsh 重启后不保留。
- 默认 `mode: manual` 不抢点击；如果期望「点文件就出 docu.md」，在设置卡片里把 `mode` 改成 `auto`
  （或显式配置 `mode: auto`）。
  1.0.1 起若装了 `dsh-better-sidebar`（其 editor tab 以 `extension` 档认领一切文件），还需在
  patch 配置里加 `priority: extension`：本插件同档下用更长的全地址 pattern 赢得平局裁决
  （1.0.0 的短 `*.md` 模式在 `builtin` 档永远排不赢）。`unsupported` 提示卡在 `extension`
  档会自动降到 `builtin`，不会抢走本插件不渲染的格式。
- 官方 `documentPreviews` 入口只覆盖文本类（`loading: 'text-pages'`）；PDF/图片的内嵌仍由本插件
  native tab 提供，系统程序打开仍走 dsh 工具栏。
- viewer 只读文本：`maxPreviewBytes`（默认 8 MiB）以上的文件直接拒绝（413），超长文件不做分页。
- 相对图片/资产读取限定在 workspace 根内（含符号链接 realpath 检查）；文档引用根目录之外的文件
  会得到 403，而不是渲染失败。
- `.csv/.tsv` 走高亮代码视图，不是表格视图；`.docx/.xlsx/.pptx` 只给提示卡，需另装对应插件。
- 主题只映射 `vscode` / `vscode-dark`；想用其它 34 套主题，把 `themeId` 配成 registry 里的 id。
- `assets/viewer/` 体积约 23 MB（含 mermaid 与 drawio stencils），npm 包会偏大。

## 许可

GPL-3.0-only。上游引擎（`markdown-viewer/markdown-viewer-extension`，SHA
`eca66a1d…`）同为 GPL-3.0-only；详见 [LICENSE](LICENSE) 与 [NOTICE](NOTICE)
（含上游 attribution 与本仓库相对上游的修改说明）。
