window.__ModuleLoader__.load({
	id: "dsh-plugin-zn-documd",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
		let react = require("react");
		let react_jsx_runtime = require("react/jsx-runtime");
		// src/shared/contract.ts
		/**
		* Shape shared by the host half and the browser half: route names, tab
		* identities, file-address parsing, and the extension classification that
		* decides which viewer a tab gets.
		*
		* This module must stay dependency-free (no `node:` imports) because the client
		* bundle includes it verbatim.
		*
		* @module dsh-plugin-zn-documd/shared/contract
		*/
		/** Plugin id: package name, Cordis row id, and settings namespace. */
		const PLUGIN_ID = "dsh-plugin-zn-documd";
		/** Route prefix registered on `ctx.webServer` by the host half. */
		const ROUTE_PREFIX = "/docu-preview";
		/** Static viewer root: `GET /docu-preview/viewer/index.html`. */
		const VIEWER_PREFIX = `${ROUTE_PREFIX}/viewer`;
		/**
		* Cache-busting segment for the viewer bundle.
		*
		* Must equal `package.json`'s version (a unit test pins it): the client loads
		* `/docu-preview/viewer/<ASSET_VERSION>/index.html`, and that subtree is served
		* with `immutable` cache headers, so a version bump is what invalidates the
		* 3.7 MB `viewer.js` instead of a revalidation on every tab open.
		*/
		const ASSET_VERSION = "2.0.0";
		/** JSON/binary API root. */
		const API_PREFIX = `${ROUTE_PREFIX}/api`;
		/** Tab body id for the docu.md renderer (also the slot key). */
		const VIEWER_TAB_ID = `${PLUGIN_ID}:viewer`;
		/** Tab kind claimed for Markdown, code and diagram files. */
		const VIEWER_KIND = "documd";
		/** Tab body id for native PDF / image embedding. */
		const NATIVE_TAB_ID = `${PLUGIN_ID}:native`;
		/** Tab kind claimed for PDF and image files. */
		const NATIVE_KIND = "documd-native";
		/** Tab body id for the "no previewer yet" card. */
		const UNSUPPORTED_TAB_ID = `${PLUGIN_ID}:unsupported`;
		/** Tab kind claimed for office/archive files this plugin cannot render. */
		const UNSUPPORTED_KIND = "documd-unsupported";
		/**
		* Renderer id inside dsh's own document-preview registry
		* (`@deepseek-ai/dsh-client-ui-sidebar-documentpreview`). Registering here makes
		* the viewer appear in the preview tab's `打开方式` list without claiming the
		* address at tab level.
		*/
		const DOCUMENT_BODY_ID = `${PLUGIN_ID}/viewer`;
		/**
		* How the plugin participates in dsh's tab competition.
		*
		* - `manual` (default): never claims an address at tab level. The viewer is
		*   only reachable through dsh's own `打开方式` list, so the built-in preview
		*   stays in charge.
		* - `auto`: additionally registers tab kinds for the extensions it can render;
		*   `priority` decides who wins against dsh's own definitions.
		* - `off`: registers nothing at all.
		*/
		const PREVIEW_MODES = [
			"manual",
			"auto",
			"off"
		];
		const DEFAULT_PREVIEW_MODE = "manual";
		/**
		* Where a document is rendered.
		*
		* - `conversation` (default): the session's own view area. The plugin registers
		*   a `conversation.view` entry (the "文档" tab beside Chat) only under this
		*   setting; a file opened while that view is showing is handed to it instead
		*   of a sidebar tab, and every opened document is mirrored there so switching
		*   to the view later shows it.
		* - `sidebar`: the right column only, as before 1.1.0. No view entry is
		*   registered, so nothing takes space in the conversation header.
		*/
		const RENDER_SURFACES = ["sidebar", "conversation"];
		const DEFAULT_RENDER_SURFACE = "conversation";
		/**
		* `conversation.view` list entry id of this plugin's document view. The host
		* persists the selected view per session under this id, so it must stay
		* stable across releases.
		*/
		const CONVERSATION_VIEW_ID = "documd";
		/** dsh tab bands, highest first: `extension` > `builtin` > `fallback`. */
		const PRIORITY_BANDS = [
			"extension",
			"builtin",
			"fallback"
		];
		const DEFAULT_PRIORITY = "builtin";
		/** Markdown files the docu.md engine renders as documents. */
		const MARKDOWN_EXTENSIONS = [".md", ".markdown"];
		/**
		* Source files rendered through the viewer's code surface. Mirrors
		* `EXT_LANG_MAP` in the vendored engine (`src/utils/extension-categories.ts`);
		* keep the two lists in sync when upgrading the vendor tree.
		*/
		const CODE_EXTENSIONS = [
			".js",
			".mjs",
			".cjs",
			".jsx",
			".ts",
			".mts",
			".cts",
			".tsx",
			".d.ts",
			".vue",
			".svelte",
			".py",
			".rb",
			".go",
			".rs",
			".java",
			".kt",
			".swift",
			".dart",
			".c",
			".cpp",
			".cc",
			".cxx",
			".h",
			".hpp",
			".hh",
			".hxx",
			".cs",
			".php",
			".lua",
			".r",
			".scala",
			".zig",
			".pl",
			".perl",
			".erl",
			".hrl",
			".escript",
			".html",
			".htm",
			".css",
			".scss",
			".sass",
			".less",
			".json",
			".jsonc",
			".json5",
			".yaml",
			".yml",
			".toml",
			".ini",
			".env",
			".properties",
			".xml",
			".xsl",
			".xslt",
			".sh",
			".bash",
			".zsh",
			".fish",
			".ps1",
			".bat",
			".cmd",
			".mdx",
			".txt",
			".log",
			".tex",
			".bib",
			".csv",
			".tsv",
			".sql"
		];
		/** Diagram files the viewer wraps into the matching render type. */
		const DIAGRAM_EXTENSIONS = [
			".mermaid",
			".mmd",
			".plantuml",
			".puml",
			".vega",
			".vl",
			".vega-lite",
			".gv",
			".dot",
			".infographic",
			".canvas",
			".drawio",
			".echarts"
		];
		/** PDF and raster/vector images shown with the browser's own renderer. */
		const NATIVE_EXTENSIONS = [
			".pdf",
			".png",
			".jpg",
			".jpeg",
			".gif",
			".webp",
			".avif",
			".bmp",
			".ico",
			".svg"
		];
		/**
		* Files that need a dedicated viewer. They are claimed so the tab shows an
		* explicit "install dsh-docx / dsh-pptx / dsh-opensheet-sidebar" card instead of
		* falling through to a text dump.
		*/
		const UNSUPPORTED_EXTENSIONS = [
			".docx",
			".doc",
			".odt",
			".rtf",
			".xlsx",
			".xls",
			".xlsm",
			".ods",
			".csv.gz",
			".pptx",
			".ppt",
			".odp",
			".epub",
			".zip",
			".gz",
			".tar",
			".7z",
			".exe",
			".dll",
			".so",
			".dylib",
			".bin",
			".class",
			".jar",
			".mp3",
			".wav",
			".mp4",
			".mov",
			".avi",
			".mkv",
			".ttf",
			".otf",
			".woff",
			".woff2"
		];
		const FILE_ADDRESS_PREFIX = "dsh-resource://file/";
		function isDriveSegment(segment) {
			return segment !== void 0 && /^[A-Za-z]:$/.test(segment);
		}
		/**
		* Read a file address back into its parts without resolving `.` or `..`.
		* Mirrors the official `parseFileAddress` so both plugins agree on identity.
		* @param address - a candidate address.
		* @returns the parts, or `undefined` when the string is not a file address.
		*/
		function parseFileAddress(address) {
			try {
				if (!address.startsWith(FILE_ADDRESS_PREFIX)) return void 0;
				const queryOrHash = address.slice(20).search(/[?#]/);
				const [scope, ...rest] = address.slice(20, queryOrHash === -1 ? void 0 : 20 + queryOrHash).split("/");
				if (scope === "session") {
					const [id, ...segments] = rest;
					if (!id || segments.length === 0) return void 0;
					return {
						scope,
						sessionId: decodeURIComponent(id),
						path: segments.map(decodeURIComponent).join("/")
					};
				}
				if (scope === "absolute") {
					const unc = rest[0] === "" && rest.length > 1;
					const segments = (unc ? rest.slice(1) : rest).map(decodeURIComponent);
					if (segments.length === 0 || segments[0] === "") return void 0;
					const joined = segments.join("/");
					if (unc) return {
						scope,
						path: `//${joined}`
					};
					return {
						scope,
						path: isDriveSegment(segments[0]) ? joined : `/${joined}`
					};
				}
				return;
			} catch {
				return;
			}
		}
		/**
		* The last path segment of a file address, decoded.
		* @param address - a file address.
		* @returns the basename, or the address itself when it has no path.
		*/
		function basenameOf(address) {
			const parsed = parseFileAddress(address);
			if (!parsed) return address;
			const segments = parsed.path.split("/").filter(Boolean);
			return segments[segments.length - 1] || address;
		}
		/**
		* Lower-cased extension of a path, including the leading dot.
		* @param path - file path or address path.
		* @returns `.md`, or `''` when the name has no extension.
		*/
		function extensionOf(path) {
			const name = path.split(/[\\/]/).pop() ?? "";
			const dot = name.lastIndexOf(".");
			if (dot <= 0) return "";
			return name.slice(dot).toLowerCase();
		}
		function matches(path, extensions) {
			const ordered = [...extensions].sort((a, b) => b.length - a.length);
			const lower = path.toLowerCase();
			return ordered.some((ext) => lower.endsWith(ext));
		}
		/**
		* Decide which tab kind a path belongs to.
		* @param path - workspace-relative or absolute path.
		* @returns the category, defaulting to `unsupported` so nothing fails silently.
		*/
		function classifyPath(path) {
			if (matches(path, MARKDOWN_EXTENSIONS) || matches(path, CODE_EXTENSIONS) || matches(path, DIAGRAM_EXTENSIONS)) return "viewer";
			if (matches(path, NATIVE_EXTENSIONS)) return "native";
			return "unsupported";
		}
		/**
		* Glob patterns (full-address form) a given kind claims in the tab registry.
		*
		* Every pattern contains a colon, so dsh matches it against the WHOLE address
		* instead of its basename. Both scopes share the "dsh-resource://file/" prefix —
		* session-scope (".../session/<id>/a.md") and absolute-scope
		* (".../absolute/Users/me/a.md") alike — so one glob covers both. The extra
		* globstar segment also makes each pattern strictly LONGER than the 22-char
		* "dsh-resource://file/star-star" pattern that other extension-band claimants
		* (notably dsh-better-sidebar's editor) register: dsh breaks same-band ties by
		* the matched pattern's length, so this plugin wins its own extensions against
		* them while never claiming anything outside the lists above.
		*/
		function patternsForCategory(category) {
			return (category === "viewer" ? [
				...MARKDOWN_EXTENSIONS,
				...CODE_EXTENSIONS,
				...DIAGRAM_EXTENSIONS
			] : category === "native" ? [...NATIVE_EXTENSIONS] : [...UNSUPPORTED_EXTENSIONS]).map((extension) => `${FILE_ADDRESS_PREFIX}**/*${extension}`);
		}
		/**
		* Rebuild a file address for another path in the same scope as `address`.
		*
		* The viewer resolves relative links to a workspace path (`src/../img/a.png`
		* normalized); the host turns that back into the address the tab registry and
		* the official text viewer understand.
		* @param address - the address of the tab doing the navigation.
		* @param path - a workspace-relative (session scope) or absolute path.
		* @returns an address, or `undefined` when `address` is not a file address.
		*/
		function formatFileAddress(address, path) {
			const parsed = parseFileAddress(address);
			if (!parsed) return void 0;
			const encoded = path.replace(/\\/g, "/").split("/").filter((segment) => segment !== "").map((segment) => /^[A-Za-z]:$/.test(segment) ? segment : encodeURIComponent(segment)).join("/");
			if (parsed.scope === "session") return `${FILE_ADDRESS_PREFIX}session/${encodeURIComponent(parsed.sessionId)}/${encoded}`;
			return `${FILE_ADDRESS_PREFIX}absolute/${encoded}`;
		}
		/** @returns whether the string is a supported preview mode. */
		function isPreviewMode(value) {
			return typeof value === "string" && PREVIEW_MODES.includes(value);
		}
		/** @returns whether the string is a dsh priority band. */
		function isPriorityBand(value) {
			return typeof value === "string" && PRIORITY_BANDS.includes(value);
		}
		/** @returns whether the string is a render surface. */
		function isRenderSurface(value) {
			return typeof value === "string" && RENDER_SURFACES.includes(value);
		}
		/**
		* Build the file address of a workspace path the way dsh itself does
		* (`fileAddressFor` in `@deepseek-ai/dsh-util-workspace-path`).
		*
		* A file address must name the session that authorizes the read: dsh's own file
		* provider refuses the session-less `absolute` form. So with a session, the path
		* becomes a `session` address — relative when it is workspace-relative, absolute
		* (`…/session/<id>//Users/me/a.md`, official grammar) when the path is absolute.
		* The `absolute` scope is only used without a session.
		*
		* @param sessionId - the session whose workspace the path belongs to.
		* @param path - workspace-relative or absolute path (either separator).
		* @returns a `dsh-resource://file/…` address.
		*/
		function fileAddressForPath(sessionId, path) {
			const normalized = path.replace(/\\/g, "/").trim();
			const encoded = normalized.split("/").filter((segment) => segment !== "" && segment !== ".").map((segment) => /^[A-Za-z]:$/.test(segment) ? segment : encodeURIComponent(segment)).join("/");
			if (!sessionId) return `${FILE_ADDRESS_PREFIX}absolute/${encoded}`;
			return `${FILE_ADDRESS_PREFIX}session/${encodeURIComponent(sessionId)}/${normalized.startsWith("/") ? "/" : ""}${encoded}`;
		}
		/** Tab kinds this plugin owns; used to filter itself out of the switch list. */
		const OWN_KINDS = [
			VIEWER_KIND,
			NATIVE_KIND,
			UNSUPPORTED_KIND
		];
		/**
		* Extensions the docu.md renderer can show, in the dot-less form dsh's
		* document-preview registry expects (`md`, not `.md`).
		*/
		function renderableExtensions() {
			return [
				...MARKDOWN_EXTENSIONS,
				...CODE_EXTENSIONS,
				...DIAGRAM_EXTENSIONS
			].map((extension) => extension.replace(/^\./, ""));
		}
		// src/client/locales.ts
		/**
		* Copy for the tab bodies, the conversation view and the settings card. Every
		* string a user can see lives here; the `locale` option on each slot
		* registration turns these dictionaries into the typed `t` seat.
		*
		* @module dsh-plugin-zn-documd/client/locales
		*/
		/** Locale namespace of the browser half (also the `locale` option on registrations). */
		const LOCALE_NAMESPACE = "documd";
		/** English copy. */
		const en = {
			"viewer.loading": "Rendering with docu.md…",
			"viewer.error": "Preview failed: {message}",
			"viewer.retry": "Retry",
			"error.title": "docu.md could not draw this part",
			"error.detail": "The error was recorded. Retry, or switch the render location.",
			"viewer.stalled": "The viewer did not finish rendering in time.",
			"viewer.outsideWorkspace": "Preview failed: {message}. Files are only read inside the workspaces dsh reports for this request. Allowed now: {roots}. Open the file from its own session, or add its folder to the plugin setting workspaceRoot.",
			"switch.label": "Preview with",
			"switch.current": "docu.md (this plugin)",
			"switch.reset": "Reset default",
			"switch.resetHelp": "Forget the remembered choice for this extension; docu.md opens it again.",
			"switch.none": "No other viewer",
			"switch.failed": "That viewer is no longer available; the remembered choice was cleared.",
			"native.openExternal": "Open in a new tab",
			"native.pdf": "PDF preview",
			"unsupported.title": "This file type is not previewed yet",
			"unsupported.detail": "{ext} files need a dedicated viewer.",
			"unsupported.binary": "This file is binary and has no registered previewer.",
			"unsupported.install": "Install dsh-docx, dsh-pptx or dsh-opensheet-sidebar to open it in the sidebar.",
			"unsupported.useViewer": "Open with {title}",
			"conversation.hint": "Documents render in the conversation view. Switch to the \"{view}\" view in the header and files opened from now on render there.",
			"view.title": "Document",
			"view.emptyTitle": "Read documents in the conversation view",
			"view.emptyDetail": "No document is open in this session. Open a Markdown, code or diagram file (file tree → right-click → \"Read with docu.md\", or a chat file link) and it renders here; or type a workspace path below.",
			"view.pickPlaceholder": "Path of this session's workspace, e.g. README.md or /abs/path/file.md",
			"view.pickSubmit": "Open",
			"view.unsupportedPath": "{path} is not a file this view renders (Markdown, code and diagram files only).",
			"view.recent": "Recent",
			"view.openInSidebar": "Open in the right sidebar",
			"view.refresh": "Refresh",
			"view.close": "Close",
			"surface.label": "Render in",
			"surface.conversation": "Conversation view",
			"surface.sidebar": "Right sidebar",
			"surface.toggleHelp": "This changes the plugin setting (Settings → Plugins → Zn docu.md Preview) and applies to every session.",
			"surface.writing": "Saving…",
			"surface.writeFailed": "The setting could not be saved.",
			"surface.readonly": "The plugin settings cannot be changed here.",
			"settings.summary": "Render in: {surface} · Mode: {mode}",
			"settings.surface": "Render documents in",
			"settings.surfaceHelp": "Conversation view: a \"Document\" view beside Chat in the session area; a file opened while that view is showing renders there and its sidebar tab closes. Right sidebar: always a tab in the right column.",
			"settings.mode": "Open files with",
			"mode.manual": "Manual (default)",
			"mode.auto": "Automatic",
			"mode.off": "Off",
			"mode.manualHelp": "Does not take over file clicks. docu.md is reachable from the \"Document\" view, the file tree menu (\"Read with docu.md\") and the host preview's \"打开方式\" list.",
			"mode.autoHelp": "Takes over clicks on Markdown, code, diagram, PDF and image files at the priority below, ahead of other viewers when set to \"extension\".",
			"mode.offHelp": "Registers nothing; the plugin is effectively disabled.",
			"settings.priority": "Priority",
			"settings.priorityHelp": "Only in automatic mode. extension outranks other extensions (such as dsh-better-sidebar's editor); builtin yields to them and beats dsh's own text preview; fallback only handles what nothing else claims.",
			"priority.extension": "extension — above other extensions",
			"priority.builtin": "builtin — below other extensions, above dsh's own",
			"priority.fallback": "fallback — only what nothing else claims",
			"settings.rememberChoice": "Remember the \"Preview with\" choice per extension",
			"settings.rememberChoiceHelp": "Stored in the browser (localStorage); a remembered viewer reopens that file type until reset.",
			"settings.save": "Save",
			"settings.reset": "Revert",
			"settings.saving": "Saving…",
			"settings.saved": "Saved",
			"settings.saveFailed": "The host rejected the write; the values were reloaded.",
			"settings.unavailable": "The plugin settings are not reachable in this client, so they cannot be edited here.",
			"settings.loading": "Loading the plugin settings…",
			"settings.overridden": "changed from the default",
			"settings.inherited": "default",
			"settings.where": "Where documents open: the \"Document\" view in the session area, or a tab in the right sidebar.",
			"action.read": "Read with docu.md",
			"action.failed": "docu.md could not open the file: {message}"
		};
		/** Simplified Chinese copy. */
		const zh = {
			"viewer.loading": "正在用 docu.md 渲染…",
			"viewer.error": "预览失败：{message}",
			"viewer.retry": "重试",
			"error.title": "docu.md 这一块没能画出来",
			"error.detail": "错误已记录。可以重试，或切换渲染位置。",
			"viewer.stalled": "查看器没有在规定时间内完成渲染，已停止等待。",
			"viewer.outsideWorkspace": "预览失败：{message}.文件只在 dsh 为本次请求报告的工作区里读取，当前允许的目录：{roots}。请在文件所属的会话里打开它，或在插件配置的 workspaceRoot 里加上该目录。",
			"switch.label": "预览方式",
			"switch.current": "docu.md（本插件）",
			"switch.reset": "恢复默认",
			"switch.resetHelp": "忘记为这个扩展名记住的选择，之后一直用 docu.md 打开。",
			"switch.none": "没有其它查看器",
			"switch.failed": "该查看器已不可用，已清除记住的选择。",
			"native.openExternal": "在新标签页打开",
			"native.pdf": "PDF 预览",
			"unsupported.title": "暂不支持预览该文件类型",
			"unsupported.detail": "{ext} 文件需要专用预览器。",
			"unsupported.binary": "这是二进制文件，没有注册的预览器。",
			"unsupported.install": "安装 dsh-docx、dsh-pptx 或 dsh-opensheet-sidebar 后可在右侧栏打开。",
			"unsupported.useViewer": "用 {title} 打开",
			"conversation.hint": "文档在会话视图里渲染。在顶部切换到「{view}」视图后，新打开的文件会在那里渲染。",
			"view.title": "文档",
			"view.emptyTitle": "在会话视图里阅读文档",
			"view.emptyDetail": "当前会话还没有打开的文档。在文件树里右键 Markdown / 代码 / 图表文件选「用 docu.md 阅读」，或点击对话里的文件链接，文档会在这里渲染；也可以在下面输入工作区路径。",
			"view.pickPlaceholder": "本会话工作区里的路径，如 README.md 或 /abs/path/file.md",
			"view.pickSubmit": "打开",
			"view.unsupportedPath": "{path} 不是本视图能渲染的文件（仅支持 Markdown / 代码 / 图表）。",
			"view.recent": "最近打开",
			"view.openInSidebar": "在右侧栏打开",
			"view.refresh": "刷新",
			"view.close": "关闭",
			"surface.label": "渲染位置",
			"surface.conversation": "会话视图",
			"surface.sidebar": "右侧栏",
			"surface.toggleHelp": "修改的是插件配置（设置 → 插件 → Zn docu.md 预览），对所有会话生效。",
			"surface.writing": "正在保存…",
			"surface.writeFailed": "设置没有保存成功。",
			"surface.readonly": "这里不能修改插件配置。",
			"settings.summary": "渲染位置：{surface} · 打开方式：{mode}",
			"settings.surface": "文档渲染在哪里",
			"settings.surfaceHelp": "会话视图：会话区域顶部多一个「文档」视图，该视图显示时打开的文件直接在里面渲染，右侧栏标签页自动收起。右侧栏：始终在右侧栏开标签页。",
			"settings.mode": "文件点击由谁打开",
			"mode.manual": "手动（默认）",
			"mode.auto": "自动",
			"mode.off": "关闭",
			"mode.manualHelp": "不接管文件点击。docu.md 的入口：会话顶部的「文档」视图、文件树右键菜单「用 docu.md 阅读」、官方预览的「打开方式」下拉。",
			"mode.autoHelp": "按下面的优先级接管 Markdown / 代码 / 图表 / PDF / 图片的文件点击；设为 extension 时排在其它插件（如 dsh-better-sidebar 的编辑器）前面。",
			"mode.offHelp": "不注册任何入口，等于停用本插件。",
			"settings.priority": "优先级",
			"settings.priorityHelp": "仅自动模式有效。extension 压过其它 extension 档的插件（如 dsh-better-sidebar 的编辑器）；builtin 让着它们、但压过官方文本预览；fallback 只接没人认领的。",
			"priority.extension": "extension —— 排在其它插件前面",
			"priority.builtin": "builtin —— 让着其它插件，压过官方预览",
			"priority.fallback": "fallback —— 只接没人认领的",
			"settings.rememberChoice": "按扩展名记住「预览方式」的选择",
			"settings.rememberChoiceHelp": "存在浏览器 localStorage 里；记住后同一扩展名一直用所选查看器打开，直到恢复默认。",
			"settings.save": "保存",
			"settings.reset": "还原",
			"settings.saving": "正在保存…",
			"settings.saved": "已保存",
			"settings.saveFailed": "宿主拒绝了写入，已重新载入当前值。",
			"settings.unavailable": "当前客户端连不上插件配置，这里无法修改。",
			"settings.loading": "正在读取插件配置…",
			"settings.overridden": "已改过默认值",
			"settings.inherited": "默认值",
			"settings.where": "文档在哪里打开：会话区域的「文档」视图，还是右侧栏的标签页。",
			"action.read": "用 docu.md 阅读",
			"action.failed": "docu.md 打开文件失败：{message}"
		};
		// src/client/options.ts
		/**
		* Registration options, fetched from the host half once at mount.
		*
		* The host owns the config (`mode`, `priority`, `rememberChoice`) because the
		* browser half cannot read cordis config. Fetching instead of hard-coding keeps
		* a single source of truth; if the route is unreachable the defaults below make
		* the plugin behave like a fresh install.
		*
		* @module dsh-plugin-zn-documd/client/options
		*/
		/** What a fresh install does: available in `打开方式`, never claims a tab. */
		const FALLBACK_OPTIONS = {
			mode: DEFAULT_PREVIEW_MODE,
			surface: DEFAULT_RENDER_SURFACE,
			priority: DEFAULT_PRIORITY,
			rememberChoice: true,
			debug: false,
			assetVersion: ASSET_VERSION
		};
		/**
		* Read `/docu-preview/api/options`.
		* @param fetcher - injectable `fetch` (defaults to the global one).
		* @param signal - aborts the request when the plugin unloads.
		* @returns validated options, or {@link FALLBACK_OPTIONS} on any failure.
		*/
		async function loadPreviewOptions(fetcher = globalThis.fetch, signal) {
			if (!fetcher) return FALLBACK_OPTIONS;
			try {
				const response = await fetcher(`${API_PREFIX}/options`, {
					...signal ? { signal } : {},
					headers: { accept: "application/json" }
				});
				if (!response.ok) return FALLBACK_OPTIONS;
				const body = await response.json();
				return {
					mode: isPreviewMode(body.mode) ? body.mode : FALLBACK_OPTIONS.mode,
					surface: isRenderSurface(body.surface) ? body.surface : FALLBACK_OPTIONS.surface,
					priority: isPriorityBand(body.priority) ? body.priority : FALLBACK_OPTIONS.priority,
					rememberChoice: typeof body.rememberChoice === "boolean" ? body.rememberChoice : FALLBACK_OPTIONS.rememberChoice,
					debug: body.debug === true,
					assetVersion: typeof body.assetVersion === "string" && /^\d+\.\d+\.\d+/.test(body.assetVersion) ? body.assetVersion : FALLBACK_OPTIONS.assetVersion
				};
			} catch {
				return FALLBACK_OPTIONS;
			}
		}
		/**
		* localStorage key prefix; one JSON record per session.
		* Keep the original prefix after the package rename so recent documents survive upgrades.
		*/
		const CONVERSATION_STORAGE_PREFIX = "dsh.documd.conversation.";
		const EMPTY = {
			document: void 0,
			recent: Object.freeze([])
		};
		/** How long a "open in the sidebar" request stays valid (the tab mounts within a moment). */
		const SIDEBAR_REQUEST_TTL_MS = 5e3;
		const entries = /* @__PURE__ */ new Map();
		const listeners = /* @__PURE__ */ new Map();
		const activeViews = /* @__PURE__ */ new Set();
		const sidebarBypass = [];
		/** Addresses the user asked for the sidebar explicitly; their tabs outlive a view switch. */
		const sidebarPins = /* @__PURE__ */ new Set();
		let nonceCounter = 0;
		function resolveStorage() {
			try {
				return typeof localStorage === "undefined" ? null : localStorage;
			} catch {
				return null;
			}
		}
		function storageKey(sessionId) {
			return `${CONVERSATION_STORAGE_PREFIX}${sessionId}`;
		}
		function parseStored(raw) {
			if (!raw) return EMPTY;
			try {
				const parsed = JSON.parse(raw);
				const address = typeof parsed.address === "string" && parsed.address ? parsed.address : void 0;
				const recent = Array.isArray(parsed.recent) ? parsed.recent.filter((item) => typeof item === "string" && item !== "") : [];
				if (address === void 0 && recent.length === 0) return EMPTY;
				return {
					document: address === void 0 ? void 0 : {
						address,
						nonce: 0
					},
					recent: Object.freeze([...new Set(recent)].slice(0, 20))
				};
			} catch {
				return EMPTY;
			}
		}
		function entryOf(sessionId) {
			let entry = entries.get(sessionId);
			if (entry === void 0) {
				const storage = resolveStorage();
				let raw = null;
				try {
					raw = storage?.getItem(storageKey(sessionId)) ?? null;
				} catch {
					raw = null;
				}
				entry = parseStored(raw);
				entries.set(sessionId, entry);
			}
			return entry;
		}
		function persist(sessionId, entry) {
			const storage = resolveStorage();
			if (!storage) return;
			try {
				if (entry.document === void 0 && entry.recent.length === 0) {
					storage.removeItem(storageKey(sessionId));
					return;
				}
				const record = {
					...entry.document ? { address: entry.document.address } : {},
					recent: [...entry.recent]
				};
				storage.setItem(storageKey(sessionId), JSON.stringify(record));
			} catch {}
		}
		function emit(sessionId) {
			const set = listeners.get(sessionId);
			if (!set) return;
			for (const listener of set) listener();
		}
		function update(sessionId, patch) {
			const current = entryOf(sessionId);
			const next = patch(current);
			if (next === current) return;
			entries.set(sessionId, next);
			persist(sessionId, next);
			emit(sessionId);
		}
		/**
		* Show a document in the conversation view of one session.
		* @param sessionId - the session whose view should show it.
		* @param address - the `dsh-resource://file/…` address.
		*/
		function publishDocument(sessionId, address) {
			update(sessionId, (entry) => {
				return {
					document: entry.document?.address === address ? entry.document : {
						address,
						nonce: ++nonceCounter
					},
					recent: Object.freeze([address, ...entry.recent.filter((item) => item !== address)].slice(0, 20))
				};
			});
		}
		/**
		* Close the document the view shows; the recent list is kept.
		* @param sessionId - the session whose view should empty.
		*/
		function clearDocument(sessionId) {
			update(sessionId, (entry) => entry.document === void 0 ? entry : {
				...entry,
				document: void 0
			});
		}
		/**
		* Record whether this plugin's conversation view is mounted for a session.
		* @param sessionId - the session.
		* @param active - `true` while the view is showing.
		*/
		function markConversationViewActive(sessionId, active) {
			if (active) activeViews.add(sessionId);
			else activeViews.delete(sessionId);
		}
		/** @returns whether the conversation view is showing for the session. */
		function isConversationViewActive(sessionId) {
			return activeViews.has(sessionId);
		}
		/**
		* Ask for one address to render in the sidebar even while the conversation
		* view is active (the view's "open in sidebar" button). The tab that mounts
		* for it consumes the request; one nobody consumes expires after
		* {@link SIDEBAR_REQUEST_TTL_MS}, so it cannot divert a later click. The
		* address is also pinned: the view leaves a tab that shows it open.
		* @param address - the address about to open in the sidebar.
		*/
		function requestSidebarOpen(address) {
			pruneSidebarRequests(Date.now());
			sidebarBypass.push({
				address,
				expires: Date.now() + SIDEBAR_REQUEST_TTL_MS
			});
			while (sidebarBypass.length > 8) sidebarBypass.shift();
			sidebarPins.add(address);
		}
		/** @returns whether the user asked for this address to stay in the sidebar. */
		function isSidebarPinned(address) {
			return sidebarPins.has(address);
		}
		/**
		* Keep only the pins whose tab is still open (a pin outliving its tab would
		* shield a later, ordinary open of the same file).
		* @param openAddresses - the addresses of the session's open docu.md tabs.
		*/
		function retainSidebarPins(openAddresses) {
			for (const address of [...sidebarPins]) if (!openAddresses.includes(address)) sidebarPins.delete(address);
		}
		/**
		* Take the sidebar request for one address, if any is still valid.
		* @param address - the address the tab opened for.
		* @returns `true` once per {@link requestSidebarOpen}.
		*/
		function consumeSidebarOpen(address) {
			pruneSidebarRequests(Date.now());
			const index = sidebarBypass.findIndex((request) => request.address === address);
			if (index === -1) return false;
			sidebarBypass.splice(index, 1);
			return true;
		}
		function pruneSidebarRequests(now) {
			for (let index = sidebarBypass.length - 1; index >= 0; index -= 1) if (sidebarBypass[index].expires <= now) sidebarBypass.splice(index, 1);
		}
		function subscribe(sessionId) {
			return (listener) => {
				let set = listeners.get(sessionId);
				if (!set) {
					set = /* @__PURE__ */ new Set();
					listeners.set(sessionId, set);
				}
				set.add(listener);
				return () => {
					const current = listeners.get(sessionId);
					if (!current) return;
					current.delete(listener);
					if (current.size === 0) listeners.delete(sessionId);
				};
			};
		}
		/**
		* The document the view shows, or `undefined` while empty.
		* @param sessionId - the session.
		* @returns the current document.
		*/
		function useConversationDocument(sessionId) {
			return (0, react.useSyncExternalStore)(subscribe(sessionId), () => entryOf(sessionId).document);
		}
		/**
		* The recent documents of the session.
		* @param sessionId - the session.
		* @returns the list, most recent first.
		*/
		function useRecentDocuments(sessionId) {
			return (0, react.useSyncExternalStore)(subscribe(sessionId), () => entryOf(sessionId).recent);
		}
		// src/client/panes.tsx
		/**
		* A centred status line.
		* @param props - the copy to show.
		* @returns the pane.
		*/
		function LoadingPane(props) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: "dm-pane",
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: "dm-status",
					children: props.label
				})
			});
		}
		/**
		* A failure card with one retry action.
		* @param props - message, action label, and the retry callback.
		* @returns the pane.
		*/
		function ErrorPane(props) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: "dm-pane",
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: "dm-status dm-status-error",
					children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dm-card",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
							className: "dm-card-title",
							children: props.message
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: "dm-actions",
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: "dm-button",
								onClick: props.onRetry,
								children: props.retryLabel
							})
						})]
					})
				})
			});
		}
		/**
		* A neutral card for "nothing can render this" states.
		* @param props - title, optional detail, and optional actions.
		* @returns the pane.
		*/
		function MessageCard(props) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: "dm-pane",
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: "dm-status",
					children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dm-card",
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
								className: "dm-card-title",
								children: props.title
							}),
							props.detail ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
								className: "dm-card-detail",
								children: props.detail
							}) : null,
							props.children
						]
					})
				})
			});
		}
		// src/client/telemetry.ts
		/**
		* Client half trace.
		*
		* The desktop GUI's browser context cannot be reached from outside (its
		* launch token lives only in the desktop process), so a bug report from
		* there has no console attached. The client half therefore posts its
		* decisions — lifecycle, registration, hand-off, render states and errors —
		* to the host half's ring buffer (`POST /api/client-log`). Reading the buffer
		* back needs `debug: true` (`GET /api/client-log`), so a production install
		* never exposes it.
		*
		* The buffer is a debugging aid, not telemetry: nothing leaves the machine,
		* events are few, and every failure to report is swallowed.
		*/
		/** Longest string kept per field; stacks keep more. */
		const TEXT_LIMIT = 400;
		const STACK_LIMIT = 1600;
		/** Events posted per second before later ones are dropped (a render loop must not flood). */
		const RATE_LIMIT = 60;
		let seq = 0;
		let windowStart = 0;
		let windowCount = 0;
		function clip(value, limit) {
			return value.length > limit ? `${value.slice(0, limit)}…` : value;
		}
		/** Make a detail object JSON-safe and bounded: strings clipped, errors described, depth capped. */
		function safeDetail(value, depth = 0) {
			if (value === null || value === void 0) return null;
			if (value instanceof Error) return describeError$2(value);
			if (typeof value === "string") return clip(value, TEXT_LIMIT);
			if (typeof value === "number" || typeof value === "boolean") return value;
			if (depth >= 3) return Array.isArray(value) ? `[array ${value.length}]` : "[object]";
			if (Array.isArray(value)) return value.slice(0, 20).map((item) => safeDetail(item, depth + 1));
			if (typeof value === "object") {
				const out = {};
				for (const [key, item] of Object.entries(value).slice(0, 30)) {
					if (typeof item === "function") continue;
					out[key] = safeDetail(item, depth + 1);
				}
				return out;
			}
			return String(value);
		}
		/** Message and stack of a thrown value, bounded. */
		function describeError$2(error) {
			if (error instanceof Error) return {
				name: error.name,
				message: clip(error.message, TEXT_LIMIT),
				...error.stack ? { stack: clip(error.stack, STACK_LIMIT) } : {}
			};
			return { message: clip(String(error), TEXT_LIMIT) };
		}
		/**
		* Post one trace event; never throws and never awaits.
		*
		* @param event - dotted name, e.g. `client.open`.
		* @param detail - small JSON-safe facts; functions and classes are dropped.
		*/
		function report(event, detail) {
			try {
				if (typeof globalThis.fetch !== "function") return;
				const now = Date.now();
				if (now < windowStart || now - windowStart > 1e3) {
					windowStart = now;
					windowCount = 0;
				}
				windowCount += 1;
				if (windowCount > RATE_LIMIT) return;
				seq += 1;
				const body = JSON.stringify({
					event,
					detail: {
						seq,
						...safeDetail(detail)
					}
				});
				globalThis.fetch(`${API_PREFIX}/client-log`, {
					method: "POST",
					headers: { "content-type": "application/json" },
					body,
					keepalive: true
				}).then((response) => void response.text()).catch(() => void 0);
			} catch {}
		}
		/**
		* Report uncaught errors and unhandled rejections of this page.
		*
		* @returns disposer that removes the listeners.
		*/
		function installErrorReporting() {
			const onError = (event) => {
				report("page.error", {
					message: event.message,
					filename: event.filename,
					line: event.lineno,
					error: describeError$2(event.error)
				});
			};
			const onRejection = (event) => {
				report("page.unhandledrejection", { error: describeError$2(event.reason) });
			};
			globalThis.addEventListener?.("error", onError);
			globalThis.addEventListener?.("unhandledrejection", onRejection);
			return () => {
				globalThis.removeEventListener?.("error", onError);
				globalThis.removeEventListener?.("unhandledrejection", onRejection);
			};
		}
		// src/client/boundary.tsx
		/**
		* Render boundary for this plugin's two surfaces.
		*
		* A throw inside the view or the tab body would otherwise blank the nearest
		* host boundary — the "white screen" a user cannot explain. The boundary
		* keeps the failure local: it reports the error to the client trace, shows a
		* readable card in place, and offers a retry that remounts the child.
		*
		* @module dsh-plugin-zn-documd/client/boundary
		*/
		/** Keep the failure of one render local and readable instead of blanking the host surface. */
		var DocumdBoundary = class extends react.Component {
			state = {
				error: void 0,
				attempt: 0
			};
			static getDerivedStateFromError(error) {
				return { error: error instanceof Error ? error : new Error(String(error)) };
			}
			componentDidCatch(error, info) {
				report("client.renderError", {
					where: this.props.where,
					error,
					componentStack: info.componentStack ?? null,
					attempt: this.state.attempt
				});
			}
			render() {
				const { error } = this.state;
				if (error === void 0) return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(react.Fragment, { children: this.props.children }, this.state.attempt);
				const { t } = this.props;
				return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: "dm-pane",
					"data-documd-boundary": this.props.where,
					children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(MessageCard, {
						title: t("error.title"),
						detail: t("error.detail"),
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("pre", {
							className: "dm-error-detail",
							children: error.message
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: "dm-button",
							onClick: () => this.setState(({ attempt }) => ({
								error: void 0,
								attempt: attempt + 1
							})),
							children: t("viewer.retry")
						})]
					})
				});
			}
		};
		// src/client/api.ts
		/**
		* Same-origin calls to the host half's `/docu-preview/api` surface.
		*
		* The browser half never sees the workspace path: it hands the tab address to
		* `POST /session`, gets a short-lived token plus the resolved path back, and
		* every later read names that token.
		*
		* @module dsh-plugin-zn-documd/client/api
		*/
		/** An API response the host refused, carrying its machine-readable code. */
		var PreviewApiError = class extends Error {
			code;
			status;
			/** For `outside_workspace`: the roots the file would have to be inside. */
			roots;
			constructor(status, code, message, roots = []) {
				super(message);
				this.name = "PreviewApiError";
				this.status = status;
				this.code = code;
				this.roots = roots;
			}
		};
		async function readError(response) {
			let code = `http_${response.status}`;
			let message = response.statusText || "request failed";
			let roots = [];
			try {
				const body = await response.json();
				if (typeof body.error === "string" && body.error) code = body.error;
				if (typeof body.message === "string" && body.message) message = body.message;
				if (Array.isArray(body.roots)) roots = body.roots.filter((root) => typeof root === "string");
			} catch {}
			return new PreviewApiError(response.status, code, message, roots);
		}
		/**
		* Ask the host to resolve one tab address and issue its preview token.
		* @param address - a `dsh-resource://file/…` address.
		* @param dark - whether the host currently draws its dark palette.
		* @param signal - aborts the request when the tab navigates or closes.
		* @param sessionId - the session whose tab or view is asking; it authorizes
		*   addresses that name no session of their own.
		* @returns the issued session.
		*/
		async function createSession(address, dark, signal, sessionId, options = {}) {
			const response = await fetch(`${API_PREFIX}/session`, {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify({
					address,
					dark,
					...sessionId ? { sessionId } : {},
					...options.frame ? { frame: true } : {}
				}),
				...signal ? { signal } : {}
			});
			if (!response.ok) throw await readError(response);
			return await response.json();
		}
		/**
		* Read the document text behind a preview token.
		* @param token - the session's token.
		* @param signal - aborts the request.
		* @returns the file payload.
		*/
		async function readDocument(token, signal) {
			const response = await fetch(`${API_PREFIX}/file?token=${encodeURIComponent(token)}`, { ...signal ? { signal } : {} });
			if (!response.ok) throw await readError(response);
			return await response.json();
		}
		/**
		* Release a token when its tab goes away (best effort; the host also expires it).
		* @param token - the session's token.
		*/
		function revokeSession(token) {
			fetch(`${API_PREFIX}/session?token=${encodeURIComponent(token)}`, { method: "DELETE" }).catch(() => {});
		}
		/**
		* Ask the host which theme id matches its current light/dark state.
		* @param dark - the appearance the tab observed.
		* @returns a theme id from the vendored registry (`vscode` / `vscode-dark` by default).
		*/
		async function resolveThemeId(dark) {
			const response = await fetch(`${API_PREFIX}/theme?dark=${dark ? "1" : "0"}`);
			if (!response.ok) throw await readError(response);
			const body = await response.json();
			return typeof body.themeId === "string" ? body.themeId : "";
		}
		/**
		* Same-origin URL of a binary asset (PDF, image) behind a token.
		* @param token - the session's token.
		* @param path - the resolved path reported by the session endpoint.
		* @returns the URL the browser can embed directly.
		*/
		function assetUrl(token, path) {
			return `${API_PREFIX}/asset?token=${encodeURIComponent(token)}&path=${encodeURIComponent(path)}`;
		}
		// src/client/iframe-bridge.ts
		/**
		* Send one message to the viewer iframe.
		* @param frame - the iframe element, or null while it is not mounted yet.
		* @param message - the protocol message.
		*/
		function postToViewer(frame, message) {
			const target = frame?.contentWindow;
			if (!target) return;
			target.postMessage(message, window.location.origin);
		}
		/**
		* Narrow an incoming `message` event to a viewer message from this iframe.
		* @param event - the window message event.
		* @param frame - the iframe that hosts the viewer.
		* @returns the protocol message, or `undefined` for anything else.
		*/
		function readViewerMessage(event, frame) {
			if (!frame || event.source !== frame.contentWindow) return void 0;
			if (event.origin !== window.location.origin) return void 0;
			const data = event.data;
			if (!data || typeof data.type !== "string") return void 0;
			return data;
		}
		// src/client/theme.ts
		/**
		* Detect whether dsh is drawing its dark palette.
		*
		* There is no theme service in the published client modules, so three
		* defensive signals are consulted in order: an explicit `data-theme` /
		* `data-color-scheme` / `class` marker on `<html>` or `<body>`, the computed
		* page background, and finally the OS-level `prefers-color-scheme` query.
		* The first signal that is unambiguous wins; a transparent background is
		* ignored rather than mistaken for black.
		*
		* @module dsh-plugin-zn-documd/client/theme
		*/
		const DARK_QUERY = "(prefers-color-scheme: dark)";
		function markerSignals() {
			const root = document.documentElement;
			const body = document.body;
			return [
				root.getAttribute("data-theme"),
				root.getAttribute("data-color-scheme"),
				root.getAttribute("data-appearance"),
				root.className,
				body?.getAttribute("data-theme"),
				body?.getAttribute("data-color-scheme"),
				body?.className
			].filter((value) => typeof value === "string").join(" ").toLowerCase();
		}
		function parseRgb(value) {
			const match = /^rgba?\(([^)]+)\)/.exec(value.trim());
			if (!match) return void 0;
			const [r, g, b, alpha] = (match[1] ?? "").split(",").map((part) => Number(part.trim()));
			if (r === void 0 || g === void 0 || b === void 0) return void 0;
			if (alpha !== void 0 && Number.isFinite(alpha) && alpha === 0) return void 0;
			if (![
				r,
				g,
				b
			].every((channel) => Number.isFinite(channel))) return void 0;
			return [
				r,
				g,
				b
			];
		}
		/**
		* Whether the host surface currently reads as dark.
		* @returns `true` for the dark palette, `false` for light.
		*/
		function detectDarkAppearance() {
			const signals = markerSignals();
			if (/(^|[\s_-])(dark|night)($|[\s_-])/.test(signals)) return true;
			if (/(^|[\s_-])(light|day)($|[\s_-])/.test(signals)) return false;
			try {
				const background = getComputedStyle(document.body ?? document.documentElement).backgroundColor;
				const rgb = parseRgb(background);
				if (rgb) {
					const [r, g, b] = rgb;
					return (.2126 * r + .7152 * g + .0722 * b) / 255 < .45;
				}
			} catch {}
			try {
				return window.matchMedia(DARK_QUERY).matches;
			} catch {
				return false;
			}
		}
		/**
		* Watch the host's appearance.
		* @param listener - called only when the dark/light verdict flips.
		* @returns a disposer that stops watching.
		*/
		function subscribeAppearance(listener) {
			let last = detectDarkAppearance();
			const fire = () => {
				const next = detectDarkAppearance();
				if (next === last) return;
				last = next;
				listener(next);
			};
			let media;
			try {
				media = window.matchMedia(DARK_QUERY);
				if (typeof media.addEventListener === "function") media.addEventListener("change", fire);
				else if (typeof media.addListener === "function") media.addListener(fire);
			} catch {
				media = void 0;
			}
			let observer;
			if (typeof MutationObserver === "function") {
				observer = new MutationObserver(fire);
				const attributes = [
					"class",
					"style",
					"data-theme",
					"data-color-scheme",
					"data-appearance"
				];
				observer.observe(document.documentElement, {
					attributes: true,
					attributeFilter: attributes
				});
				if (document.body) observer.observe(document.body, {
					attributes: true,
					attributeFilter: attributes
				});
			}
			return () => {
				if (media) {
					if (typeof media.removeEventListener === "function") media.removeEventListener("change", fire);
					else if (typeof media.removeListener === "function") media.removeListener(fire);
				}
				observer?.disconnect();
			};
		}
		// src/client/document-frame.tsx
		/**
		* How long a frame may take to report `VIEWER_RENDERED` before the plugin
		* stops waiting and says so. A cold boot is ~0.6–0.9 s; a warm swap ~50 ms.
		*/
		const RENDER_WATCHDOG_MS = 12e3;
		/** Line the reader had reached, kept across hide/show and reopen. */
		const scrollMemory = /* @__PURE__ */ new Map();
		function nowMs() {
			return typeof performance !== "undefined" ? performance.now() : Date.now();
		}
		function roundMs(value) {
			return Math.round(value * 10) / 10;
		}
		function describeError$1(error) {
			if (error instanceof Error) return error.message;
			return String(error);
		}
		/** The directory the viewer resolves relative assets against (keeps the slash). */
		function fileDirOf(documentPath) {
			const slash = documentPath.lastIndexOf("/");
			return slash >= 0 ? documentPath.slice(0, slash + 1) : "";
		}
		/**
		* The failure text of a refused open, in the viewer's language.
		*
		* The host answers with a machine-readable code; "outside the workspace" also
		* names the roots, because that is what tells the user which folder to open.
		* @param t - the plugin's translate seat.
		* @param state - the error state.
		* @returns the localized message.
		*/
		function describeFailure(t, state) {
			if (state.code === "stalled") return t("viewer.stalled");
			if (state.code === "outside_workspace") return t("viewer.outsideWorkspace", {
				message: state.message,
				roots: state.roots && state.roots.length > 0 ? state.roots.join("\n") : "—"
			});
			return t("viewer.error", { message: state.message });
		}
		/**
		* Report one open's phase timings to the host.
		*
		* The host keeps them in memory and echoes them from `/api/diagnostics` while
		* `debug: true`; this is a diagnostics channel, so failures are ignored.
		*/
		function reportTiming(address, timing) {
			if (!timing) return;
			try {
				fetch(`${API_PREFIX}/metrics`, {
					method: "POST",
					headers: { "content-type": "application/json" },
					keepalive: true,
					body: JSON.stringify({
						kind: "open",
						address,
						timeline: {
							...timing.marks,
							total: roundMs(nowMs() - timing.started)
						},
						viewer: timing.viewer
					})
				}).catch(() => {});
			} catch {}
		}
		/**
		* Nudge the compositor after a render.
		*
		* A large iframe inside a scrolled, sticky-positioned container can keep
		* showing its blank first layer until something forces a repaint (seen in
		* Electron shells as a white rectangle although the document is there). One
		* invisible opacity round-trip on the next two frames is that something, and
		* costs nothing when the frame painted fine.
		*/
		function settleFrame(frame) {
			if (!frame || typeof requestAnimationFrame !== "function") return;
			frame.style.opacity = "0.999";
			requestAnimationFrame(() => {
				requestAnimationFrame(() => {
					frame.style.opacity = "";
				});
			});
		}
		/**
		* What the page says about the frame, for the trace: whether it has a box,
		* whether its document has content, and what colour it painted.
		* @param frame - the viewer iframe.
		* @returns plain facts; every field is `null` when it cannot be read.
		*/
		function frameFacts(frame) {
			const facts = {
				width: null,
				height: null,
				docHeight: null,
				bodyBackground: null,
				painted: null
			};
			if (!frame) return facts;
			try {
				const box = frame.getBoundingClientRect();
				facts.width = Math.round(box.width);
				facts.height = Math.round(box.height);
				const doc = frame.contentDocument;
				if (doc && doc.body) {
					facts.docHeight = doc.documentElement?.scrollHeight ?? null;
					facts.bodyBackground = (doc.defaultView?.getComputedStyle(doc.body))?.backgroundColor ?? null;
					facts.painted = (doc.documentElement?.dataset.viewerReady ?? "") === "1";
				}
			} catch {}
			return facts;
		}
		/**
		* Render files through the docu.md iframe, one frame per surface.
		* @param props - the address, copy, navigation helper and toolbar.
		* @returns the frame (under its toolbar), a loading line, or an explicit failure card.
		*/
		function DocumentFrame(props) {
			const { address, sessionId, assetVersion, t, openResource, suppliedContent, attempt = 0, onRetry, toolbar } = props;
			const frameRef = (0, react.useRef)(null);
			/** Bumped to re-create the iframe (viewer failed to boot). */
			const [frameKey, setFrameKey] = (0, react.useState)(0);
			/**
			* The URL the current frame was created with, and the key it belongs to.
			* Later documents bring their own token through `OPEN_DOCUMENT`; changing
			* the `src` instead would navigate the frame and lose the booted viewer.
			*/
			const frameSrcRef = (0, react.useRef)(void 0);
			const [phase, setPhase] = (0, react.useState)({ kind: "idle" });
			const phaseRef = (0, react.useRef)(phase);
			phaseRef.current = phase;
			const addressRef = (0, react.useRef)(address);
			addressRef.current = address;
			const openResourceRef = (0, react.useRef)(openResource);
			openResourceRef.current = openResource;
			const deliveredRef = (0, react.useRef)("");
			/** Whether this frame ever painted a document (then nothing covers it again). */
			const paintedRef = (0, react.useRef)(false);
			const timingRef = (0, react.useRef)(null);
			const watchdogRef = (0, react.useRef)(null);
			/** The token of the document before the current one; revoked once the current one painted. */
			const supersededTokenRef = (0, react.useRef)(void 0);
			const currentTokenRef = (0, react.useRef)(void 0);
			/** The last document the host delivered, kept so a failed frame can be restarted on it. */
			const lastDocRef = (0, react.useRef)(void 0);
			const clearWatchdog = () => {
				if (watchdogRef.current !== null) {
					clearTimeout(watchdogRef.current);
					watchdogRef.current = null;
				}
			};
			/** Give the viewer `RENDER_WATCHDOG_MS` to report `address`, then say so. */
			const armWatchdog = (address) => {
				clearWatchdog();
				const started = timingRef.current?.started ?? nowMs();
				watchdogRef.current = setTimeout(() => {
					watchdogRef.current = null;
					const current = phaseRef.current;
					if (current.kind === "showing" && !current.rendered && current.doc.address === address) {
						report("client.frame", {
							address,
							sessionId: sessionId ?? null,
							kind: "watchdog",
							ms: roundMs(nowMs() - started),
							frame: frameFacts(frameRef.current)
						});
						setPhase({
							kind: "error",
							message: "the viewer did not report a render in time",
							code: "stalled",
							viewer: true
						});
					}
				}, RENDER_WATCHDOG_MS);
			};
			/** Hand a loaded document to the viewer, once per token. */
			const deliver = (doc) => {
				const frame = frameRef.current;
				if (!frame || deliveredRef.current === doc.token) return;
				deliveredRef.current = doc.token;
				if (timingRef.current) timingRef.current.marks.deliver = roundMs(nowMs() - timingRef.current.started);
				const line = scrollMemory.get(doc.address);
				postToViewer(frame, {
					type: "OPEN_DOCUMENT",
					token: doc.token,
					content: doc.content,
					filename: doc.filename,
					fileDir: fileDirOf(doc.path),
					...line && line > 1 ? { targetLine: line } : {}
				});
			};
			const deliverRef = (0, react.useRef)(deliver);
			deliverRef.current = deliver;
			const deliverCurrent = () => {
				const current = phaseRef.current;
				if (current.kind === "showing") deliverRef.current(current.doc);
			};
			(0, react.useEffect)(() => clearWatchdog, []);
			(0, react.useEffect)(() => {
				if (!address) {
					setPhase({
						kind: "error",
						message: "this view has no file address",
						viewer: false
					});
					return;
				}
				const controller = new AbortController();
				let live = true;
				let issuedToken;
				report("client.frame", {
					address,
					sessionId: sessionId ?? null,
					kind: "loading"
				});
				const timing = {
					started: nowMs(),
					marks: {}
				};
				const lap = (name) => {
					timing.marks[name] = roundMs(nowMs() - timing.started);
				};
				setPhase((previous) => previous.kind === "showing" ? {
					...previous,
					rendered: true
				} : { kind: "loading" });
				timingRef.current = timing;
				(async () => {
					const session = await createSession(address, detectDarkAppearance(), controller.signal, sessionId, { frame: true });
					lap("session");
					if (!live) {
						revokeSession(session.token);
						return;
					}
					issuedToken = session.token;
					if (session.category !== "viewer") throw new Error(`the host classified this file as ${session.category}`);
					const content = suppliedContent ?? (await readDocument(session.token, controller.signal)).content;
					lap("content");
					if (!live) return;
					report("client.frame", {
						address,
						sessionId: sessionId ?? null,
						kind: "ready",
						ms: roundMs(nowMs() - timing.started),
						bytes: content.length
					});
					const doc = {
						address,
						token: session.token,
						filename: session.filename,
						path: session.path,
						content,
						themeId: session.themeId,
						session
					};
					supersededTokenRef.current = currentTokenRef.current !== doc.token ? currentTokenRef.current : void 0;
					currentTokenRef.current = doc.token;
					lastDocRef.current = doc;
					timingRef.current = timing;
					armWatchdog(address);
					setPhase({
						kind: "showing",
						doc,
						rendered: false
					});
					deliver(doc);
				})().catch((error) => {
					if (!live) return;
					clearWatchdog();
					report("client.frame", {
						address,
						sessionId: sessionId ?? null,
						kind: "error",
						message: describeError$1(error),
						code: error instanceof PreviewApiError ? error.code : null,
						error
					});
					setPhase({
						kind: "error",
						message: describeError$1(error),
						viewer: false,
						...error instanceof PreviewApiError ? {
							code: error.code,
							roots: error.roots
						} : {}
					});
				});
				return () => {
					live = false;
					controller.abort();
					clearWatchdog();
					if (issuedToken && deliveredRef.current !== issuedToken) revokeSession(issuedToken);
				};
			}, [
				address,
				attempt,
				suppliedContent,
				sessionId
			]);
			(0, react.useEffect)(() => {
				const onMessage = (event) => {
					const frame = frameRef.current;
					const message = readViewerMessage(event, frame);
					if (!message) return;
					const currentAddress = addressRef.current;
					switch (message.type) {
						case "VIEWER_READY":
							if (timingRef.current) {
								timingRef.current.marks.ready = roundMs(nowMs() - timingRef.current.started);
								if (message.timing) timingRef.current.viewer = message.timing;
							}
							deliverCurrent();
							break;
						case "VIEWER_RENDERED": {
							const timing = timingRef.current;
							if (timing) {
								timing.marks.rendered = roundMs(nowMs() - timing.started);
								if (message.timing) timing.viewer = message.timing;
							}
							reportTiming(currentAddress, timing);
							timingRef.current = null;
							const current = phaseRef.current;
							if (current.kind !== "showing") break;
							if (message.documentKey && message.documentKey !== current.doc.path) {
								deliveredRef.current = "";
								deliverRef.current(current.doc);
								break;
							}
							clearWatchdog();
							paintedRef.current = true;
							if (supersededTokenRef.current) {
								revokeSession(supersededTokenRef.current);
								supersededTokenRef.current = void 0;
							}
							setPhase({
								kind: "showing",
								doc: current.doc,
								rendered: true
							});
							settleFrame(frame);
							report("client.frameRendered", {
								address: currentAddress,
								sessionId: sessionId ?? null,
								ms: timing ? roundMs(nowMs() - timing.started) : null,
								frame: frameFacts(frame)
							});
							break;
						}
						case "EXPORT_RESULT": break;
						case "VIEWER_SCROLL_LINE_CHANGED":
							if (Number.isFinite(message.line) && message.line > 0) scrollMemory.set(currentAddress, message.line);
							break;
						case "WORKSPACE_NAVIGATE": {
							const next = formatFileAddress(currentAddress, message.path);
							if (next) openResourceRef.current(next);
							break;
						}
						case "OPEN_URL":
							window.open(message.url, "_blank", "noopener,noreferrer");
							break;
						case "VIEWER_ERROR":
							clearWatchdog();
							report("client.frame", {
								address: currentAddress,
								sessionId: sessionId ?? null,
								kind: "viewer-error",
								message: message.message || "the viewer failed to render",
								frame: frameFacts(frame)
							});
							setPhase({
								kind: "error",
								message: message.message || "the viewer failed to render",
								viewer: true
							});
					}
				};
				window.addEventListener("message", onMessage);
				return () => {
					window.removeEventListener("message", onMessage);
				};
			}, [sessionId]);
			(0, react.useEffect)(() => () => {
				if (currentTokenRef.current) revokeSession(currentTokenRef.current);
				currentTokenRef.current = void 0;
			}, []);
			(0, react.useEffect)(() => subscribeAppearance((dark) => {
				resolveThemeId(dark).then((themeId) => {
					if (themeId) postToViewer(frameRef.current, {
						type: "SYNC_HOST_UI",
						themeId
					});
				}).catch(() => {});
			}), []);
			const showing = phase.kind === "showing" ? phase : void 0;
			const session = showing?.doc.session;
			const bar = toolbar?.({
				session,
				waiting: phase.kind === "loading" || showing !== void 0 && !showing.rendered
			}) ?? null;
			if (phase.kind === "idle" || phase.kind === "loading") return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "dm-pane",
				children: [bar, /* @__PURE__ */ (0, react_jsx_runtime.jsx)(LoadingPane, { label: t("viewer.loading") })]
			});
			if (phase.kind === "error") {
				const message = describeFailure(t, phase);
				const canRetry = onRetry !== void 0 || phase.viewer && lastDocRef.current !== void 0;
				const retry = () => {
					const doc = lastDocRef.current;
					if (phase.viewer && doc) {
						report("client.frameRestart", {
							address: doc.address,
							sessionId: sessionId ?? null
						});
						deliveredRef.current = "";
						paintedRef.current = false;
						timingRef.current = {
							started: nowMs(),
							marks: {}
						};
						armWatchdog(doc.address);
						setPhase({
							kind: "showing",
							doc,
							rendered: false
						});
						setFrameKey((key) => key + 1);
						return;
					}
					onRetry?.();
				};
				return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dm-pane",
					children: [bar, canRetry ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ErrorPane, {
						message,
						retryLabel: t("viewer.retry"),
						onRetry: retry
					}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(LoadingPane, { label: message })]
				});
			}
			if (frameSrcRef.current?.key !== frameKey) frameSrcRef.current = {
				key: frameKey,
				src: `${VIEWER_PREFIX}/${assetVersion}/index.html?token=${encodeURIComponent(phase.doc.token)}&theme=${encodeURIComponent(phase.doc.themeId)}`
			};
			const firstPaint = !phase.rendered && !paintedRef.current;
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "dm-pane",
				children: [
					bar,
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("iframe", {
						ref: frameRef,
						className: "dm-frame",
						title: phase.doc.filename,
						src: frameSrcRef.current.src,
						onLoad: () => {
							const timing = timingRef.current;
							if (timing) timing.marks.iframeLoad = roundMs(nowMs() - timing.started);
							deliveredRef.current = "";
							deliverCurrent();
						}
					}, frameKey),
					firstPaint && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: "dm-overlay",
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(LoadingPane, { label: t("viewer.loading") })
					})
				]
			});
		}
		// src/client/preferences.ts
		/**
		* Remembered "preview method" choice.
		*
		* dsh's tab registry cannot change a type's rank at runtime, so the plugin
		* implements the switch the way the product does: the tab body asks the
		* sidebar controller to reopen the same address with the chosen `kind`
		* (`replaceTab`). A small `localStorage` map keeps that choice per file
		* extension, so reopening a `.md` file does not snap back to the old viewer.
		*
		* @module dsh-plugin-zn-documd/client/preferences
		*/
		/**
		* One JSON map for all extensions; entries are tab kinds.
		* Keep the original key after the package rename so existing choices survive upgrades.
		*/
		const CHOICE_STORAGE_KEY = "dsh-plugin-documd:preview-choice";
		/** @returns the browser store, or `undefined` outside a browser. */
		function defaultStorage() {
			try {
				return typeof localStorage === "undefined" ? void 0 : localStorage;
			} catch {
				return;
			}
		}
		/**
		* Key one path falls under.
		* @param path - file path or address.
		* @returns `.md`-style lowercase extension, or `*` for extensionless names.
		*/
		function preferenceKeyFor(path) {
			return extensionOf(path) || "*";
		}
		/**
		* Read the remembered kind for one file.
		* @param path - file path or address.
		* @param storage - injectable store.
		* @returns a kind, or `undefined` when nothing was remembered.
		*/
		function readChoice(path, storage = defaultStorage()) {
			if (!storage) return void 0;
			try {
				const raw = storage.getItem(CHOICE_STORAGE_KEY);
				if (!raw) return void 0;
				const value = JSON.parse(raw)[preferenceKeyFor(path)];
				return typeof value === "string" && value ? value : void 0;
			} catch {
				return;
			}
		}
		/**
		* Persist one choice.
		* @param path - file path or address.
		* @param kind - tab kind to open next time.
		* @param storage - injectable store.
		*/
		function writeChoice(path, kind, storage = defaultStorage()) {
			if (!storage) return;
			let parsed = {};
			try {
				const raw = storage.getItem(CHOICE_STORAGE_KEY);
				const candidate = raw ? JSON.parse(raw) : {};
				if (candidate && typeof candidate === "object" && !Array.isArray(candidate)) parsed = candidate;
			} catch {
				parsed = {};
			}
			try {
				parsed[preferenceKeyFor(path)] = kind;
				storage.setItem(CHOICE_STORAGE_KEY, JSON.stringify(parsed));
			} catch {}
		}
		/**
		* Forget the choice for one extension.
		* @param path - file path or address.
		* @param storage - injectable store.
		*/
		function clearChoice(path, storage = defaultStorage()) {
			if (!storage) return;
			try {
				const raw = storage.getItem(CHOICE_STORAGE_KEY);
				if (!raw) return;
				const parsed = JSON.parse(raw);
				delete parsed[preferenceKeyFor(path)];
				storage.setItem(CHOICE_STORAGE_KEY, JSON.stringify(parsed));
			} catch {}
		}
		/**
		* Whether a remembered kind should be re-applied on open.
		* @param kind - remembered tab kind.
		* @returns `true` only for a kind this plugin does not own.
		*/
		function shouldReopenWith(kind) {
			return typeof kind === "string" && kind !== "" && !OWN_KINDS.includes(kind);
		}
		// src/client/viewer-switcher.tsx
		/**
		* Options worth listing: every type that is not this plugin's own.
		* @param alternatives - candidates as the sidebar registry ranks them.
		* @returns the other viewers, in rank order.
		*/
		function otherViewers(alternatives) {
			return alternatives.filter((candidate) => !OWN_KINDS.includes(candidate.kind) && candidate.kind !== "documd").map((candidate) => ({
				kind: candidate.kind,
				title: candidate.title,
				...candidate.id ? { id: candidate.id } : {}
			}));
		}
		/**
		* A resource tab is titled by its file, so two other viewers of the same
		* document read the same ("README.md"); the definition id tells them apart.
		*/
		function optionLabel(option, sharedTitles) {
			if (option.id && sharedTitles.has(option.title)) return `${option.title} · ${option.id}`;
			return option.title;
		}
		/** Titles that more than one option shares. */
		function sharedTitles(options) {
			const seen = /* @__PURE__ */ new Set();
			const shared = /* @__PURE__ */ new Set();
			for (const option of options) {
				if (seen.has(option.title)) shared.add(option.title);
				seen.add(option.title);
			}
			return shared;
		}
		/**
		* Render the switch.
		*
		* The list shows this viewer as the current choice followed by the others, so
		* the control reads as "what is this file open with". Choosing another one
		* hands the document over; the select keeps showing the current viewer because
		* this component goes away with the document.
		*
		* @param props - copy, address, candidates, and the hand-off action.
		* @returns the labelled select, with a reset button when a choice is remembered.
		*/
		function ViewerSwitcher(props) {
			const { t, address, alternatives, openWith, remember, onSwitched } = props;
			const options = otherViewers(alternatives);
			const titles = sharedTitles([...options, {
				kind: VIEWER_KIND,
				title: t("switch.current")
			}]);
			const [remembered, setRemembered] = (0, react.useState)(() => readChoice(address) !== void 0);
			const [failed, setFailed] = (0, react.useState)(false);
			const choose = (kind) => {
				if (!kind || kind === "documd") return;
				setFailed(false);
				try {
					if (remember) writeChoice(address, kind);
					openWith(address, kind);
					onSwitched?.(kind);
				} catch {
					clearChoice(address);
					setRemembered(false);
					setFailed(true);
				}
			};
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
				className: "dm-switcher",
				"data-documd-switch": true,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: "dm-switcher-label",
						children: t("switch.label")
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("select", {
						className: "dm-switcher-select",
						value: VIEWER_KIND,
						"aria-label": t("switch.label"),
						disabled: options.length === 0,
						onChange: (event) => {
							choose(event.currentTarget.value);
						},
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
							value: VIEWER_KIND,
							children: t("switch.current")
						}), options.map((option) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
							value: option.kind,
							children: optionLabel(option, titles)
						}, option.kind))]
					}),
					options.length === 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: "dm-switcher-note",
						children: t("switch.none")
					}),
					remember && remembered && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
						type: "button",
						className: "dm-switcher-reset",
						title: t("switch.resetHelp"),
						onClick: () => {
							clearChoice(address);
							setRemembered(false);
						},
						children: t("switch.reset")
					}),
					failed && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: "dm-switcher-note",
						role: "status",
						"data-documd-switch-failed": true,
						children: t("switch.failed")
					})
				]
			});
		}
		// src/client/settings.ts
		const SETTINGS_FIELDS = [
			"surface",
			"mode",
			"priority",
			"rememberChoice"
		];
		function projectValues(raw, fallback) {
			const source = raw ?? {};
			return {
				surface: isRenderSurface(source.surface) ? source.surface : fallback.surface,
				mode: isPreviewMode(source.mode) ? source.mode : fallback.mode,
				priority: isPriorityBand(source.priority) ? source.priority : fallback.priority,
				rememberChoice: typeof source.rememberChoice === "boolean" ? source.rememberChoice : fallback.rememberChoice
			};
		}
		/** A field the user layer names is overridden; the others inherit. */
		function projectOverridden(user) {
			const raw = user && typeof user === "object" ? user : {};
			return {
				surface: "surface" in raw,
				mode: "mode" in raw,
				priority: "priority" in raw,
				rememberChoice: "rememberChoice" in raw
			};
		}
		/** Compare two snapshots field by field; references may differ per read. */
		function sameSettings(a, b) {
			return a.status === b.status && a.writable === b.writable && a.revision === b.revision && JSON.stringify(a.values) === JSON.stringify(b.values) && JSON.stringify(a.overridden) === JSON.stringify(b.overridden);
		}
		/**
		* Settings model shared by the settings card, the toggle and the re-plan.
		*
		* It owns one subscription to the host form and republishes a snapshot whose
		* reference only changes when a fact changes (the contract of a hooks source).
		*/
		var SettingsController = class {
			form;
			fallback;
			current;
			listeners = /* @__PURE__ */ new Set();
			off;
			constructor(form, fallback) {
				this.form = form;
				this.fallback = fallback;
				this.current = this.project(form?.getSnapshot());
				this.off = form?.subscribe(() => {
					const next = this.project(form.getSnapshot());
					if (sameSettings(this.current, next)) return;
					this.current = next;
					for (const listener of [...this.listeners]) listener();
				}) ?? (() => {});
			}
			project(snapshot) {
				if (!snapshot || snapshot.status !== "ready") return {
					status: snapshot?.status ?? "unavailable",
					writable: false,
					revision: void 0,
					values: this.fallback,
					overridden: {
						surface: false,
						mode: false,
						priority: false,
						rememberChoice: false
					}
				};
				const values = projectValues(snapshot.value, this.fallback);
				return {
					status: "ready",
					writable: snapshot.writable,
					revision: snapshot.revision,
					values,
					overridden: projectOverridden(snapshot.user)
				};
			}
			/** @returns the current snapshot. (Bound: usable as a `useSyncExternalStore` reader.) */
			getSnapshot = () => this.current;
			/**
			* Listen for accepted changes. (Bound: usable as a `useSyncExternalStore` subscription.)
			* @param listener - called after a fact changed.
			* @returns the unsubscribe function.
			*/
			subscribe = (listener) => {
				this.listeners.add(listener);
				return () => {
					this.listeners.delete(listener);
				};
			};
			/**
			* Write one field.
			* @param field - the setting.
			* @param value - the new value.
			* @returns whether the host accepted the write.
			*/
			set(field, value) {
				return this.submit([{
					op: "set",
					path: [field],
					value
				}], this.current.revision);
			}
			/**
			* Submit edits atomically.
			* @param ops - the write operations.
			* @param expectedRevision - the revision the editor read.
			* @returns whether the host accepted the write.
			*/
			async submit(ops, expectedRevision) {
				if (!this.form) return false;
				return this.form.mutate([...ops], expectedRevision);
			}
			/** @returns the face a registration hands to its component. */
			inject() {
				return {
					hooks: { settings: {
						getSnapshot: () => this.getSnapshot(),
						subscribe: (listener) => this.subscribe(listener)
					} },
					submit: (ops, expectedRevision) => this.submit(ops, expectedRevision)
				};
			}
			/** Release the host subscription (plugin unload). */
			dispose() {
				this.off();
				this.listeners.clear();
			}
		};
		/**
		* Build the controller from the plugin's settings namespace.
		*
		* The namespace is the entry id of the patch row, which the bundle ships as
		* its package name. Nothing is gated on the form: a profile that renamed the
		* row keeps working on the `/api/options` values with writes refused.
		*
		* @param ctx - client root context.
		* @param fallback - the values `/api/options` reported.
		* @returns the controller; the caller disposes it.
		*/
		function createSettingsController(ctx, fallback) {
			const form = ctx.configForms?.get(PLUGIN_ID);
			return new SettingsController(form, fallback);
		}
		/**
		* Build the operations that turn `base` into `draft`, field by field.
		*
		* A field equal to the plugin's resolved default is `unset` rather than set
		* to that value, so the user layer stays minimal and later default changes
		* reach the profile.
		*
		* @param draft - the edited values.
		* @param base - the resolved values the editor started from.
		* @param defaults - the plugin's own defaults.
		* @returns the operations, possibly empty.
		*/
		function buildSettingsOps(draft, base, defaults) {
			const ops = [];
			for (const field of SETTINGS_FIELDS) {
				if (JSON.stringify(draft[field]) === JSON.stringify(base[field])) continue;
				if (JSON.stringify(draft[field]) === JSON.stringify(defaults[field])) ops.push({
					op: "unset",
					path: [field]
				});
				else ops.push({
					op: "set",
					path: [field],
					value: draft[field]
				});
			}
			return ops;
		}
		// src/client/settings-card.tsx
		/** Resolved plugin defaults (what an `unset` falls back to). */
		const DEFAULTS = {
			mode: "manual",
			surface: "conversation",
			priority: "builtin",
			rememberChoice: true
		};
		function surfaceLabel(t, surface) {
			return surface === "conversation" ? t("surface.conversation") : t("surface.sidebar");
		}
		function modeLabel(t, mode) {
			return mode === "manual" ? t("mode.manual") : mode === "auto" ? t("mode.auto") : t("mode.off");
		}
		function priorityLabel(t, priority) {
			return t(`priority.${priority}`);
		}
		/**
		* Two buttons that switch where documents render.
		* @param props - the controller and copy.
		* @returns the toggle, or `null` while the settings are unreachable.
		*/
		function SurfaceToggle(props) {
			const { settings, t } = props;
			const snapshot = (0, react.useSyncExternalStore)(settings.subscribe, settings.getSnapshot);
			const [writing, setWriting] = (0, react.useState)(false);
			const [failed, setFailed] = (0, react.useState)(false);
			const available = snapshot.status === "ready" && snapshot.writable;
			if (snapshot.status !== "ready" && snapshot.status !== "loading") return null;
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
				className: "dm-segmented",
				role: "group",
				"aria-label": t("surface.label"),
				"data-documd-surface-toggle": true,
				title: available ? t("surface.toggleHelp") : t("surface.readonly"),
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: "dm-segmented-label",
						children: t("surface.label")
					}),
					RENDER_SURFACES.map((surface) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
						type: "button",
						className: "dm-segment",
						"aria-pressed": snapshot.values.surface === surface,
						disabled: !available || writing,
						onClick: () => {
							setWriting(true);
							setFailed(false);
							settings.set("surface", surface).then((ok) => {
								setWriting(false);
								setFailed(!ok);
							});
						},
						children: surfaceLabel(t, surface)
					}, surface)),
					writing && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: "dm-segmented-status",
						children: t("surface.writing")
					}),
					failed && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: "dm-segmented-status dm-segmented-status-failed",
						"data-documd-surface-failed": true,
						children: t("surface.writeFailed")
					})
				]
			});
		}
		/**
		* The configuration form of the plugin.
		* @param props - the page view, copy, the settings hook and the write action.
		* @returns the one-line summary or the form.
		*/
		function SettingsCard(props) {
			const { t, useSettings, submit } = props;
			const view = props.view ?? "page";
			const snapshot = useSettings((state) => state);
			const [draft, setDraft] = (0, react.useState)(snapshot.values);
			const [status, setStatus] = (0, react.useState)("idle");
			(0, react.useEffect)(() => {
				setDraft(snapshot.values);
			}, [snapshot.values]);
			const dirty = Object.keys(draft).some((field) => JSON.stringify(draft[field]) !== JSON.stringify(snapshot.values[field]));
			const canWrite = snapshot.status === "ready" && snapshot.writable;
			const save = () => {
				if (!canWrite || !dirty) return;
				setStatus("saving");
				const ops = buildSettingsOps(draft, snapshot.values, DEFAULTS);
				submit(ops, snapshot.revision).then((ok) => {
					setStatus(ok ? "saved" : "failed");
				});
			};
			if (view === "summary") return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
				className: "dm-settings-summary",
				"data-documd-settings-summary": true,
				children: t("settings.summary", {
					surface: surfaceLabel(t, snapshot.values.surface),
					mode: modeLabel(t, snapshot.values.mode)
				})
			});
			if (snapshot.status === "loading") return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
				className: "dm-settings-status",
				children: t("settings.loading")
			});
			if (snapshot.status !== "ready") return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
				className: "dm-settings-status",
				"data-documd-settings-unavailable": true,
				children: t("settings.unavailable")
			});
			const set = (field, value) => {
				setStatus("idle");
				setDraft((current) => ({
					...current,
					[field]: value
				}));
			};
			const tag = (field) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
				className: snapshot.overridden[field] ? "dm-tag dm-tag-overridden" : "dm-tag",
				title: t("settings.inherited"),
				children: snapshot.overridden[field] ? t("settings.overridden") : t("settings.inherited")
			});
			const statusText = status === "saving" ? t("settings.saving") : status === "saved" ? t("settings.saved") : status === "failed" ? t("settings.saveFailed") : !snapshot.writable ? t("surface.readonly") : "";
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "dm-settings",
				"data-documd-settings": view,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: "dm-settings-lead",
						children: t("settings.where")
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dm-settings-row",
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
								className: "dm-settings-label",
								children: [t("settings.surface"), tag("surface")]
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: "dm-segmented",
								role: "radiogroup",
								"aria-label": t("settings.surface"),
								children: RENDER_SURFACES.map((surface) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									type: "button",
									role: "radio",
									className: "dm-segment",
									"aria-checked": draft.surface === surface,
									disabled: !canWrite,
									onClick: () => {
										set("surface", surface);
									},
									children: surfaceLabel(t, surface)
								}, surface))
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
								className: "dm-settings-help",
								children: t("settings.surfaceHelp")
							})
						]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dm-settings-row",
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
								className: "dm-settings-label",
								htmlFor: "documd-settings-mode",
								children: [t("settings.mode"), tag("mode")]
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("select", {
								id: "documd-settings-mode",
								className: "dm-select",
								value: draft.mode,
								disabled: !canWrite,
								onChange: (event) => {
									const mode = event.currentTarget.value;
									if (PREVIEW_MODES.includes(mode)) set("mode", mode);
								},
								children: PREVIEW_MODES.map((mode) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
									value: mode,
									children: modeLabel(t, mode)
								}, mode))
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
								className: "dm-settings-help",
								"data-documd-mode-help": true,
								children: t(`mode.${draft.mode}Help`)
							})
						]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dm-settings-row",
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
								className: "dm-settings-label",
								htmlFor: "documd-settings-priority",
								children: [t("settings.priority"), tag("priority")]
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("select", {
								id: "documd-settings-priority",
								className: "dm-select",
								value: draft.priority,
								disabled: !canWrite || draft.mode !== "auto",
								onChange: (event) => {
									const priority = event.currentTarget.value;
									if ([
										"extension",
										"builtin",
										"fallback"
									].includes(priority)) set("priority", priority);
								},
								children: [
									"extension",
									"builtin",
									"fallback"
								].map((priority) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("option", {
									value: priority,
									children: priorityLabel(t, priority)
								}, priority))
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
								className: "dm-settings-help",
								children: t("settings.priorityHelp")
							})
						]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dm-settings-row",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
							className: "dm-settings-label dm-settings-check",
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: draft.rememberChoice,
									disabled: !canWrite,
									onChange: (event) => {
										set("rememberChoice", event.currentTarget.checked);
									}
								}),
								t("settings.rememberChoice"),
								tag("rememberChoice")
							]
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
							className: "dm-settings-help",
							children: t("settings.rememberChoiceHelp")
						})]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dm-settings-footer",
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: "dm-button dm-button-primary",
								disabled: !canWrite || !dirty || status === "saving",
								onClick: save,
								children: t("settings.save")
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								type: "button",
								className: "dm-button",
								disabled: !dirty || status === "saving",
								onClick: () => {
									setDraft(snapshot.values);
									setStatus("idle");
								},
								children: t("settings.reset")
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: "dm-settings-status",
								"data-documd-settings-status": status,
								children: statusText
							})
						]
					})
				]
			});
		}
		// src/client/conversation-view.tsx
		/**
		* Render the document view of one session.
		* @param props - the session id, copy, and the injected navigation helpers.
		* @returns the open document, or the empty state with its picker.
		*/
		function ConversationDocView(props) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DocumdBoundary, {
				where: "view",
				t: props.t,
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ConversationDocViewBody, { ...props })
			});
		}
		function ConversationDocViewBody(props) {
			const { sessionId, t, alternatives, openWithKind, assetVersion, settings, dismissMirrorsOf } = props;
			const document = useConversationDocument(sessionId);
			const recent = useRecentDocuments(sessionId);
			const settingsSnapshot = (0, react.useSyncExternalStore)(settings.subscribe, settings.getSnapshot);
			const surface = settingsSnapshot.values.surface;
			const rememberChoice = settingsSnapshot.values.rememberChoice;
			const [attempt, setAttempt] = (0, react.useState)(0);
			const [draft, setDraft] = (0, react.useState)("");
			const [issue, setIssue] = (0, react.useState)(null);
			(0, react.useEffect)(() => {
				markConversationViewActive(sessionId, true);
				report("client.viewMount", {
					sessionId,
					surface
				});
				if (surface === "conversation" && document !== void 0) dismissMirrorsOf(sessionId, document.address);
				return () => {
					report("client.viewUnmount", { sessionId });
					markConversationViewActive(sessionId, false);
				};
			}, [
				sessionId,
				surface,
				dismissMirrorsOf
			]);
			const open = (address) => {
				publishDocument(sessionId, address);
			};
			const submit = (event) => {
				event.preventDefault();
				const path = draft.trim();
				if (!path) return;
				const address = fileAddressForPath(sessionId, path);
				const parsed = parseFileAddress(address);
				if (parsed === void 0 || classifyPath(parsed.path) !== "viewer") {
					setIssue("not-renderable");
					return;
				}
				setIssue(null);
				setDraft("");
				open(address);
			};
			const picker = /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("form", {
				className: "dm-picker",
				onSubmit: submit,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
					className: "dm-input",
					value: draft,
					placeholder: t("view.pickPlaceholder"),
					"aria-label": t("view.pickPlaceholder"),
					spellCheck: false,
					onChange: (event) => {
						setDraft(event.currentTarget.value);
						if (issue) setIssue(null);
					}
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
					type: "submit",
					className: "dm-button",
					children: t("view.pickSubmit")
				})]
			});
			if (document === void 0) return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: "dm-conversation",
				"data-documd-view": "empty",
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: "dm-status",
					children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dm-card",
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
								className: "dm-card-title",
								children: t("view.emptyTitle")
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
								className: "dm-card-detail",
								children: t("view.emptyDetail")
							}),
							picker,
							issue === "not-renderable" && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
								className: "dm-card-issue",
								"data-documd-picker-issue": true,
								children: t("view.unsupportedPath", { path: draft.trim() })
							}),
							recent.length > 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
								className: "dm-card-section",
								children: t("view.recent")
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: "dm-recent",
								"data-documd-recent": true,
								children: recent.map((address) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									type: "button",
									className: "dm-chip",
									title: address,
									onClick: () => {
										open(address);
									},
									children: basenameOf(address)
								}, address))
							})] }),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: "dm-card-footer",
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(SurfaceToggle, {
									settings,
									t
								})
							})
						]
					})
				})
			});
			const address = document.address;
			const parsed = parseFileAddress(address);
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: "dm-conversation",
				"data-documd-view": "document",
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DocumentFrame, {
					address,
					sessionId,
					assetVersion,
					t,
					openResource: open,
					attempt,
					onRetry: () => {
						setAttempt((value) => value + 1);
					},
					toolbar: () => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: "dm-toolbar",
						"data-documd-toolbar": true,
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: "dm-toolbar-title",
								children: basenameOf(address)
							}),
							parsed && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: "dm-toolbar-path",
								title: parsed.path,
								children: parsed.path
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
								className: "dm-toolbar-actions",
								children: [
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)(ViewerSwitcher, {
										t,
										address,
										alternatives: alternatives(address),
										openWith: openWithKind,
										remember: rememberChoice,
										onSwitched: () => {
											clearDocument(sessionId);
										}
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)(SurfaceToggle, {
										settings,
										t
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
										type: "button",
										className: "dm-button",
										title: t("view.openInSidebar"),
										onClick: () => {
											requestSidebarOpen(address);
											openWithKind(address, VIEWER_KIND);
										},
										children: t("view.openInSidebar")
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
										type: "button",
										className: "dm-button",
										title: t("view.refresh"),
										onClick: () => {
											setAttempt((value) => value + 1);
										},
										children: t("view.refresh")
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
										type: "button",
										className: "dm-button",
										title: t("view.close"),
										onClick: () => {
											clearDocument(sessionId);
										},
										children: t("view.close")
									})
								]
							})
						]
					})
				})
			});
		}
		// src/client/document-bridge.ts
		let current;
		/**
		* Publish the sidebar helpers for document-slot bodies.
		* @param actions - helpers bound to the client context.
		*/
		function setDocumentActions(actions) {
			current = actions;
		}
		/**
		* Read the helpers published by the registration.
		* @returns the helpers, or `undefined` before registration.
		*/
		function getDocumentActions() {
			return current;
		}
		// src/client/native-tab.tsx
		function describeError(error) {
			if (error instanceof Error) return error.message;
			return String(error);
		}
		/**
		* Embed one PDF or image.
		* @param props - tab information and copy.
		* @returns the embedded file or an explicit failure card.
		*/
		function NativeTab(props) {
			const { useTabInfo, t } = props;
			const address = useTabInfo().tab.navigation.address;
			const [state, setState] = (0, react.useState)({ kind: "loading" });
			const [attempt, setAttempt] = (0, react.useState)(0);
			(0, react.useEffect)(() => {
				if (!address) {
					setState({
						kind: "error",
						message: "this tab has no file address"
					});
					return;
				}
				const controller = new AbortController();
				let live = true;
				let issuedToken;
				setState({ kind: "loading" });
				createSession(address, detectDarkAppearance(), controller.signal).then((session) => {
					if (!live) {
						revokeSession(session.token);
						return;
					}
					issuedToken = session.token;
					setState({
						kind: "ready",
						session
					});
				}).catch((error) => {
					if (!live) return;
					setState({
						kind: "error",
						message: describeError(error)
					});
				});
				return () => {
					live = false;
					controller.abort();
					if (issuedToken) revokeSession(issuedToken);
				};
			}, [address, attempt]);
			if (state.kind === "loading") return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(LoadingPane, { label: t("viewer.loading") });
			if (state.kind === "error") return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ErrorPane, {
				message: t("viewer.error", { message: state.message }),
				retryLabel: t("viewer.retry"),
				onRetry: () => {
					setAttempt((value) => value + 1);
				}
			});
			if (state.session.category !== "native") return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(MessageCard, {
				title: t("unsupported.title"),
				detail: t("unsupported.detail", { ext: extensionOf(state.session.path) || state.session.filename })
			});
			const url = assetUrl(state.session.token, state.session.path);
			if (extensionOf(state.session.path) === ".pdf") return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: "dm-pane",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("iframe", {
					className: "dm-native-frame",
					title: t("native.pdf"),
					src: url
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: "dm-actions dm-native-actions",
					children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("a", {
						className: "dm-button",
						href: url,
						target: "_blank",
						rel: "noreferrer",
						children: t("native.openExternal")
					})
				})]
			});
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: "dm-pane",
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: "dm-native-image",
					children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("img", {
						src: url,
						alt: state.session.filename
					})
				})
			});
		}
		// src/client/view-switch.ts
		/** Where the conversation package renders its view chips. */
		const CONVERSATION_TABS_SELECTOR = "[data-conversation-tabs] [role=\"tab\"]";
		/**
		* Find the view chip that carries `label`.
		* @param root - the document (or anything with `querySelectorAll`).
		* @param label - the view title exactly as rendered, whitespace-trimmed.
		* @returns the chip, or `null` when there is none.
		*/
		function findViewTab(root, label) {
			const wanted = label.trim();
			if (!wanted) return null;
			let tabs;
			try {
				tabs = root.querySelectorAll(CONVERSATION_TABS_SELECTOR);
			} catch {
				return null;
			}
			for (let index = 0; index < tabs.length; index += 1) {
				const tab = tabs[index];
				if (tab && (tab.textContent ?? "").trim() === wanted) return tab;
			}
			return null;
		}
		/**
		* Select the view called `label` the way a click on its chip would.
		* @param root - the document to look in; `undefined` when there is none.
		* @param label - the view title.
		* @returns what happened; see `SwitchOutcome`.
		*/
		function selectConversationView(root, label) {
			if (!root) return "unavailable";
			const tab = findViewTab(root, label);
			if (!tab) return "unavailable";
			if (tab.getAttribute("aria-selected") === "true") return "active";
			tab.click();
			return "requested";
		}
		// src/client/open-redirect.ts
		/**
		* Decide whether an open should be answered by the conversation view.
		*
		* @param input - the facts of the open.
		* @returns whether the view takes the document.
		*/
		function shouldRedirectToView(input) {
			if (input.surface !== "conversation") return false;
			if (input.requestedSidebar) return false;
			if (input.destination === "float") return false;
			if (!(input.requestedKind !== void 0 ? input.requestedKind === "documd" : input.winner === "documd")) return false;
			return input.viewActive || input.switchable;
		}
		/**
		* Wrap the right column's open methods for as long as the returned disposer
		* is not called.
		*
		* @param ctx - client root context (`sidebarRight`, `sidebarRightTabs`, `locale`).
		* @param settings - the settings model `surface` is read from.
		* @param hooks - plan-owned cleanup.
		* @param environment - the page; defaults to the global `document` when there is one.
		* @returns a disposer that restores the original methods.
		*/
		function installOpenRedirect(ctx, settings, hooks, environment = { document: typeof document === "undefined" ? void 0 : document }) {
			const service = ctx.sidebarRight;
			const viewLabel = ctx.locale.bind(LOCALE_NAMESPACE)("view.title");
			/** A "在右侧栏打开" pin lasts as long as the tab it was asked for. */
			const prunePins = () => {
				try {
					const tabs = ctx.sidebarRight.openTabs?.getSnapshot();
					if (!Array.isArray(tabs)) return;
					retainSidebarPins(tabs.filter((tab) => tab?.kind === VIEWER_KIND).map((tab) => String(tab.contentId)));
				} catch {}
			};
			const intercept = (sessionId, address, options) => {
				if (typeof sessionId !== "string" || sessionId === "" || typeof address !== "string") {
					report("client.open", {
						address: String(address),
						reason: "no session on screen",
						answered: false
					});
					return false;
				}
				prunePins();
				let winner;
				if (options?.kind === void 0) try {
					winner = ctx.sidebarRightTabs.candidates(address)[0]?.kind;
				} catch {
					winner = void 0;
				}
				const surface = settings.getSnapshot().values.surface;
				const viewActive = isConversationViewActive(sessionId);
				const redirect = shouldRedirectToView({
					surface,
					viewActive,
					switchable: sessionId === service.mounted?.getSnapshot(),
					requestedSidebar: isSidebarPinned(address),
					winner,
					requestedKind: options?.kind,
					destination: options?.destination
				});
				const facts = {
					sessionId,
					address,
					kind: options?.kind ?? null,
					winner: winner ?? null,
					surface,
					viewActive
				};
				if (!redirect) {
					report("client.open", {
						...facts,
						answered: false
					});
					return false;
				}
				if (consumeSidebarOpen(address)) {
					report("client.open", {
						...facts,
						answered: false,
						reason: "asked for the right column"
					});
					return false;
				}
				let switched = null;
				if (!viewActive) {
					switched = selectConversationView(environment.document, viewLabel);
					if (switched === "unavailable") {
						report("client.open", {
							...facts,
							answered: false,
							reason: "view chip not on screen"
						});
						return false;
					}
				}
				report("client.open", {
					...facts,
					answered: true,
					switched
				});
				publishDocument(sessionId, address);
				if (viewActive) hooks.dismissMirrorsOf(sessionId, address);
				return true;
			};
			const wrapped = [];
			let active = true;
			const wrap = (name) => {
				const original = service[name];
				if (typeof original !== "function") return;
				const wasOwn = Object.prototype.hasOwnProperty.call(service, name);
				const wrapper = function(...args) {
					if (active && intercept(...split(service, name, args))) return void 0;
					return Reflect.apply(original, this ?? service, args);
				};
				Object.defineProperty(service, name, {
					value: wrapper,
					writable: true,
					configurable: true
				});
				wrapped.push({
					name,
					original,
					wasOwn,
					wrapper
				});
			};
			try {
				wrap("openResourceIn");
				wrap("openResource");
			} catch {
				active = false;
				restore(service, wrapped);
				return () => {};
			}
			if (wrapped.length === 0) return () => {};
			return () => {
				active = false;
				restore(service, wrapped);
			};
		}
		/**
		* The arguments of one navigation call, by method: `openResource(address,
		* options)` reads the session from the on-screen session; `openResourceIn(sessionId,
		* address, options)` receives it.
		*/
		function split(service, name, args) {
			const [first, second, third] = args;
			const options = name === "openResource" ? second : third;
			return name === "openResource" ? [
				service.mounted?.getSnapshot(),
				first,
				options
			] : [
				first,
				second,
				options
			];
		}
		function restore(service, wrapped) {
			const target = service;
			for (const { name, original, wasOwn, wrapper } of [...wrapped].reverse()) try {
				if (target[name] !== wrapper) continue;
				if (wasOwn) Object.defineProperty(service, name, {
					value: original,
					writable: true,
					configurable: true
				});
				else delete target[name];
			} catch {}
		}
		// src/client/preview-tab.tsx
		/**
		* Render one file through the docu.md iframe.
		* @param props - tab information, copy, and the injected navigation helpers.
		* @returns the frame, a loading line, or an explicit failure card.
		*/
		function PreviewTab(props) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DocumdBoundary, {
				where: "tab",
				t: props.t,
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(PreviewTabBody, { ...props })
			});
		}
		function PreviewTabBody(props) {
			const { useTabInfo, t, openResource, alternatives, openWithKind, assetVersion, settings, dismissTab, sessionId, suppliedContent, addressOverride, showSwitcher = true } = props;
			const info = useTabInfo();
			const address = addressOverride ?? info.tab.navigation.address;
			const tabId = info.tab.id;
			const settingsSnapshot = (0, react.useSyncExternalStore)(settings.subscribe, settings.getSnapshot);
			const surface = settingsSnapshot.values.surface;
			const rememberChoice = settingsSnapshot.values.rememberChoice;
			const preferenceApplied = (0, react.useRef)(false);
			const [attempt, setAttempt] = (0, react.useState)(0);
			const [handoff, setHandoff] = (0, react.useState)(() => surface === "conversation" && showSwitcher ? "pending" : "sidebar");
			/**
			* Apply a remembered "preview method" choice once per tab.
			*
			* dsh cannot change a type's rank at runtime; it can reopen the same address
			* as another type and replace this tab, which is exactly what the switch
			* does. A remembered kind that no longer exists throws, in which case the
			* stale entry is dropped and this viewer stays.
			*/
			(0, react.useEffect)(() => {
				if (preferenceApplied.current) return;
				preferenceApplied.current = true;
				if (!showSwitcher || !rememberChoice || !address) return;
				const remembered = readChoice(address);
				if (!shouldReopenWith(remembered)) return;
				try {
					openWithKind(address, remembered, tabId);
				} catch {
					clearChoice(address);
				}
			}, [
				address,
				tabId,
				openWithKind,
				rememberChoice,
				showSwitcher
			]);
			(0, react.useEffect)(() => {
				if (handoff !== "pending") return;
				const requestedSidebar = address ? isSidebarPinned(address) || consumeSidebarOpen(address) : false;
				const viewActive = isConversationViewActive(sessionId);
				if (address && !requestedSidebar) publishDocument(sessionId, address);
				report("client.handoff", {
					address,
					sessionId,
					tabId,
					surface,
					viewActive,
					requestedSidebar
				});
				if (address && surface === "conversation" && viewActive && !requestedSidebar) {
					setHandoff("handed-off");
					dismissTab(sessionId, tabId);
					return;
				}
				setHandoff("sidebar");
			}, [
				handoff,
				address,
				sessionId,
				tabId,
				dismissTab,
				surface
			]);
			const visible = info.tab.visible;
			(0, react.useEffect)(() => {
				if (!showSwitcher || !visible || handoff !== "sidebar" || !address) return;
				if (consumeSidebarOpen(address)) return;
				publishDocument(sessionId, address);
				const viewActive = isConversationViewActive(sessionId);
				report("client.reveal", {
					address,
					sessionId,
					tabId,
					surface,
					viewActive,
					pinned: isSidebarPinned(address)
				});
				if (surface === "conversation" && viewActive && !isSidebarPinned(address)) {
					setHandoff("handed-off");
					dismissTab(sessionId, tabId);
				}
			}, [
				visible,
				showSwitcher,
				handoff,
				address,
				sessionId,
				dismissTab,
				surface
			]);
			if (handoff !== "sidebar") return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: "dm-pane",
				"data-documd-handoff": handoff
			});
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DocumentFrame, {
				address,
				sessionId,
				assetVersion,
				t,
				openResource,
				...suppliedContent === void 0 ? {} : { suppliedContent },
				attempt,
				onRetry: () => {
					setAttempt((value) => value + 1);
				},
				toolbar: () => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [surface === "conversation" && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: "dm-hint",
					"data-documd-hint": true,
					children: t("conversation.hint", { view: t("view.title") })
				}), showSwitcher && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: "dm-switch",
					"data-documd-switch": true,
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(SurfaceToggle, {
						settings,
						t
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ViewerSwitcher, {
						t,
						address,
						alternatives: alternatives(address),
						openWith: (file, kind) => openWithKind(file, kind, tabId),
						remember: rememberChoice
					})]
				})] })
			});
		}
		/**
		* The same viewer, registered as one option in dsh's own preview.
		*
		* dsh reads text pages itself and hands them over, so this body only creates a
		* token for assets and pushes the supplied text into the frame. dsh's toolbar
		* already owns the "打开方式" switch here; ours would be redundant.
		*
		* @param props - document-slot props.
		* @returns the frame, or `null` for content kinds this viewer cannot show.
		*/
		function DocumdDocumentBody(props) {
			const content = props.content;
			if (content.kind !== "text") return null;
			const actions = getDocumentActions();
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DocumdBoundary, {
				where: "document",
				t: props.t,
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(DocumentFrame, {
					address: props.resourceAddress,
					assetVersion: actions?.assetVersion ?? "",
					t: props.t,
					openResource: actions?.openResource ?? (() => {}),
					suppliedContent: content.text
				})
			});
		}
		// src/client/unsupported-tab.tsx
		/**
		* Explain what is missing instead of failing silently.
		* @param props - tab information, copy, and the registry bridge.
		* @returns the card.
		*/
		function UnsupportedTab(props) {
			const { useTabInfo, t, alternatives, openWithKind } = props;
			const address = useTabInfo().tab.navigation.address;
			const [available, setAvailable] = (0, react.useState)([]);
			(0, react.useEffect)(() => {
				setAvailable(address ? alternatives(address) : []);
			}, [address, alternatives]);
			const extension = extensionOf(address) || address;
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(MessageCard, {
				title: t("unsupported.title"),
				detail: t("unsupported.detail", { ext: extension }),
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
					className: "dm-card-detail",
					children: t("unsupported.install")
				}), available.length > 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: "dm-actions",
					children: available.map((entry) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
						type: "button",
						className: "dm-button",
						onClick: () => {
							openWithKind(address, entry.kind);
						},
						children: t("unsupported.useViewer", { title: entry.title })
					}, entry.kind))
				}) : null]
			});
		}
		// src/client/registration.ts
		/** Tab kind of the right column's own guide page (`GUIDE_KIND` in the host). */
		const GUIDE_KIND = "guide";
		/** Display order of the conversation view entry, after Chat and before zn's terminal (35). */
		const CONVERSATION_VIEW_ORDER = 30;
		/** Id of the file-tree action this plugin registers in dsh-better-sidebar. */
		const FILE_ACTION_ID = `${PLUGIN_ID}:read`;
		const NOTHING = {
			viewer: false,
			native: false,
			unsupported: false,
			documentPreviews: false,
			fileAction: false
		};
		/**
		* Whether the "文档" conversation view is registered: only while documents are
		* set to render there, so it never takes a place in the conversation header
		* for someone who opens everything in the right column.
		*
		* @param values - the settings that decide it.
		* @returns whether the view should exist.
		*/
		function wantsConversationView(values) {
			return values.mode !== "off" && values.surface === "conversation";
		}
		/**
		* Decide what to register.
		*
		* - `off` registers nothing.
		* - `auto` claims markdown/code/diagram and PDF/images at `priority`; the
		*   "install a viewer" card is demoted from `extension` to `builtin` (see
		*   `bandForCategory`).
		* - `manual` (default) claims nothing on its own: the viewer type registers at
		*   `fallback` — the official text tab's catch-all is the same band, so the
		*   plugin never wins a plain file click — and is reached through the
		*   conversation view, the file-tree action and the `打开方式` list, all of
		*   which name its kind. The unsupported card stays at `builtin` to beat the
		*   official text dump for office files.
		*
		* @param options - validated host options.
		* @returns the plan.
		*/
		function planRegistrations(options) {
			if (options.mode === "off") return NOTHING;
			if (options.mode === "auto") return {
				viewer: options.priority,
				native: options.priority,
				unsupported: bandForCategory(options.priority, "unsupported"),
				documentPreviews: true,
				fileAction: true
			};
			return {
				viewer: "fallback",
				native: false,
				unsupported: "builtin",
				documentPreviews: true,
				fileAction: true
			};
		}
		/**
		* Band for one category's claim, given the plan's band.
		*
		* The "install a viewer" card must never outrank another extension's real
		* viewer: dsh ranks `extension` above `builtin`, so at `extension` the card
		* would steal formats it cannot render (`.zip`, `.mp3`, …) from editors like
		* dsh-better-sidebar's. Demoting it to `builtin` keeps exactly its original
		* behavior — beat the official text fallback, yield to every extension-band
		* claim — regardless of the configured `priority`.
		*
		* @param priority - the configured band.
		* @param category - the category whose band is needed.
		* @returns the band the definition should register at.
		*/
		function bandForCategory(priority, category) {
			if (category !== "unsupported") return priority;
			return priority === "extension" ? "builtin" : priority;
		}
		function definitionFor(category, id, kind, priority) {
			return {
				id,
				kind,
				multiple: true,
				patterns: patternsForCategory(category),
				priority,
				title: (address) => basenameOf(address),
				canOpen: (address) => {
					const parsed = parseFileAddress(address);
					return parsed !== void 0 && classifyPath(parsed.path) === category;
				}
			};
		}
		/**
		* Build the navigation helpers the bodies and the conversation view share.
		*
		* They do not depend on the plan, so every plan (and the view) hands the same
		* object to its components; settings are read live through `settings`.
		*
		* @param ctx - client root context.
		* @param settings - the settings model the bodies read `surface` from.
		* @param options - validated host options (asset version).
		* @returns the shared helpers.
		*/
		function createViewerActions(ctx, settings, options) {
			const alternatives = (address) => {
				let candidates;
				try {
					candidates = ctx.sidebarRightTabs.candidates(address);
				} catch (error) {
					report("client.candidatesError", {
						address,
						error
					});
					return [];
				}
				const listed = [];
				for (const candidate of candidates) {
					if (OWN_KINDS.includes(candidate.kind)) continue;
					try {
						listed.push({
							kind: candidate.kind,
							title: candidate.title(address),
							...candidate.id ? { id: candidate.id } : {}
						});
					} catch (error) {
						report("client.candidateTitleError", {
							address,
							kind: candidate.kind,
							error
						});
					}
				}
				return listed;
			};
			const openWithKind = (address, kind, tabId) => {
				ctx.sidebarRight.openResource(address, {
					kind,
					...tabId ? { replaceTab: tabId } : {}
				});
			};
			/**
			* Close tabs whose documents moved to the conversation view.
			*
			* Opening them expanded the column (dsh never opens hidden content); when
			* nothing else is open there, collapse it again first so the layout returns
			* to what the user had, then drop the tabs. Other tabs keep the column open.
			*/
			const dismissTabs = (sessionId, tabIds) => {
				if (tabIds.length === 0) return;
				const others = ctx.sidebarRight.openTabs.getSnapshot().filter((tab) => tab.sessionId === sessionId && !tabIds.includes(tab.tabId) && tab.kind !== GUIDE_KIND);
				try {
					if (others.length === 0) ctx.sidebarRight.hide(tabIds[0]);
					for (const tabId of tabIds) ctx.sidebarRight.close(tabId);
				} catch {}
			};
			/**
			* Close the session's docu.md tabs that only mirror what the conversation
			* view shows, keeping the ones asked for explicitly ("在右侧栏打开").
			* Runs when the view comes on screen with `surface: conversation`.
			*/
			const dismissMirrored = (sessionId) => {
				const tabs = ctx.sidebarRight.openTabs.getSnapshot().filter((tab) => tab.sessionId === sessionId && tab.kind === "documd");
				retainSidebarPins(tabs.map((tab) => tab.contentId));
				dismissTabs(sessionId, tabs.filter((tab) => !isSidebarPinned(tab.contentId)).map((tab) => tab.tabId));
			};
			/**
			* Close the session's docu.md tabs that show exactly this document, so the
			* view is the only place it is rendered. A document asked for in the right
			* column ("在右侧栏打开") keeps its tab.
			*/
			const dismissMirrorsOf = (sessionId, address) => {
				if (isSidebarPinned(address)) return;
				const mirrors = ctx.sidebarRight.openTabs.getSnapshot().filter((tab) => tab.sessionId === sessionId && tab.kind === "documd" && tab.contentId === address);
				dismissTabs(sessionId, mirrors.map((tab) => tab.tabId));
			};
			const actions = {
				openResource: (address) => {
					ctx.sidebarRight.openResource(address);
				},
				alternatives,
				openWithKind,
				dismissMirrorsOf,
				assetVersion: options.assetVersion,
				settings,
				dismissTab: (sessionId, tabId) => dismissTabs(sessionId, [tabId]),
				dismissMirrored
			};
			setDocumentActions(actions);
			return actions;
		}
		/**
		* Register the planned types, bodies and entry points (everything but the
		* conversation view).
		*
		* @param ctx - client root context.
		* @param options - validated host options.
		* @param actions - the shared navigation helpers.
		* @returns a disposer that tears the whole plan down (before the next one).
		*/
		function registerCore(ctx, options, actions) {
			const plan = planRegistrations(options);
			const t = ctx.locale.bind(LOCALE_NAMESPACE);
			const disposers = [];
			const add = (register, label) => {
				try {
					disposers.push(ctx.effect(register, label));
					report("client.registered", { label });
				} catch (error) {
					report("client.registerError", {
						label,
						error
					});
				}
			};
			const injected = actions;
			const { alternatives, openWithKind } = actions;
			const definitions = [];
			if (plan.viewer) definitions.push(definitionFor("viewer", VIEWER_TAB_ID, VIEWER_KIND, plan.viewer));
			if (plan.native) definitions.push(definitionFor("native", NATIVE_TAB_ID, NATIVE_KIND, plan.native));
			if (plan.unsupported) definitions.push(definitionFor("unsupported", UNSUPPORTED_TAB_ID, UNSUPPORTED_KIND, plan.unsupported));
			for (const definition of definitions) add(() => ctx.sidebarRightTabs.register(definition), `${PLUGIN_ID}: ${definition.kind} tab type`);
			if (plan.viewer) {
				add(() => ctx.slots.inject("sidebar.right.pane.tab", () => ctx.slots.register({
					name: "sidebar.right.pane.tab",
					key: VIEWER_TAB_ID,
					locale: LOCALE_NAMESPACE,
					inject: () => injected
				}, PreviewTab)), `${PLUGIN_ID}: viewer body`);
				add(() => installOpenRedirect(ctx, actions.settings, { dismissMirrorsOf: actions.dismissMirrorsOf }), `${PLUGIN_ID}: open redirect`);
			}
			if (plan.native) add(() => ctx.slots.inject("sidebar.right.pane.tab", () => ctx.slots.register({
				name: "sidebar.right.pane.tab",
				key: NATIVE_TAB_ID,
				locale: LOCALE_NAMESPACE
			}, NativeTab)), `${PLUGIN_ID}: native body`);
			if (plan.unsupported) add(() => ctx.slots.inject("sidebar.right.pane.tab", () => ctx.slots.register({
				name: "sidebar.right.pane.tab",
				key: UNSUPPORTED_TAB_ID,
				locale: LOCALE_NAMESPACE,
				inject: () => ({
					alternatives,
					openWithKind
				})
			}, UnsupportedTab)), `${PLUGIN_ID}: unsupported body`);
			if (plan.documentPreviews) {
				add(() => ctx.documentPreviews.register({
					id: DOCUMENT_BODY_ID,
					extensions: renderableExtensions(),
					priority: "builtin",
					title: () => "docu.md",
					loading: "text-pages",
					wrap: false
				}), `${PLUGIN_ID}: document preview`);
				add(() => ctx.slots.inject("sidebar.right.tab.document", () => ctx.slots.register({
					name: "sidebar.right.tab.document",
					key: DOCUMENT_BODY_ID,
					locale: LOCALE_NAMESPACE
				}, DocumdDocumentBody)), `${PLUGIN_ID}: document body`);
			}
			if (plan.fileAction) {
				const betterSidebar = ctx.reflect.get("betterSidebar", false);
				if (betterSidebar && typeof betterSidebar.registerFileAction === "function") add(() => betterSidebar.registerFileAction({
					id: FILE_ACTION_ID,
					label: () => t("action.read"),
					when: (row) => !row.isDir && classifyPath(row.path) === "viewer",
					run: ({ path, sessionId, fail }) => {
						try {
							const address = fileAddressForPath(sessionId ?? "", path);
							if (parseFileAddress(address) === void 0) throw new Error(path);
							report("client.fileAction", {
								path,
								sessionId: sessionId ?? null,
								address
							});
							ctx.sidebarRight.openResource(address, { kind: VIEWER_KIND });
						} catch (error) {
							report("client.fileActionError", {
								path,
								sessionId: sessionId ?? null,
								error
							});
							fail(t("action.failed", { message: error instanceof Error ? error.message : String(error) }));
						}
					}
				}), `${PLUGIN_ID}: file-tree action`);
			}
			return () => {
				for (const dispose of disposers.reverse()) try {
					dispose();
				} catch {}
			};
		}
		/**
		* Register the "文档" conversation view (or rather: hand its registration to
		* the host, which lists it beside Chat). Dispose to take the chip away again;
		* the host re-reads the view list live.
		*
		* @param ctx - client root context.
		* @param actions - the shared navigation helpers.
		* @returns a disposer that unregisters the view.
		*/
		function registerConversationView(ctx, actions) {
			const t = ctx.locale.bind(LOCALE_NAMESPACE);
			return ctx.effect(() => ctx.slots.inject("conversation.view", () => ctx.slots.register({
				name: "conversation.view",
				id: CONVERSATION_VIEW_ID,
				order: CONVERSATION_VIEW_ORDER,
				label: () => t("view.title"),
				locale: LOCALE_NAMESPACE,
				inject: () => actions
			}, ConversationDocView)), `${PLUGIN_ID}: conversation view`);
		}
		/**
		* Register the plugin's configuration card (once; independent of the plan).
		* @param ctx - client root context.
		* @param settings - the settings model the card edits through.
		*/
		function registerSettingsCard(ctx, settings) {
			ctx.effect(() => ctx.slots.inject("plugins.bundle.config", () => ctx.slots.register({
				name: "plugins.bundle.config",
				key: PLUGIN_ID,
				locale: LOCALE_NAMESPACE,
				inject: () => settings.inject()
			}, SettingsCard)), `${PLUGIN_ID}: settings card`);
		}
		// src/client/styles.ts
		/**
		* The one stylesheet the tab bodies inject.
		*
		* Slot components render inside host-owned markup, so scope comes from a
		* `dm-` prefix rather than a root element. Colours are host theme aliases;
		* geometry follows the host's 12/13/14px type scale.
		*
		* @module dsh-plugin-zn-documd/client/styles
		*/
		const CSS = `
.dm-pane {
  display: flex;
  flex-direction: column;
  position: relative;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  /* The iframe scrolls internally; this pane must never become a second
     scroll container, and must not clip the frame's own scrollbar. */
  overflow: hidden;
  background: var(--dsw-alias-bg-base, #ffffff);
  color: var(--dsw-alias-label-primary, #1f2023);
  font-family: inherit;
  font-size: 13px;
  line-height: 20px;
}
.dm-switch {
  display: flex;
  flex: none;
  align-items: center;
  gap: 8px;
  box-sizing: border-box;
  padding: 6px 10px;
  border-bottom: 0.5px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.08));
  background: var(--dsw-alias-bg-layer-1, #f6f7f9);
}
/* "打开方式" switch (sidebar tab and conversation view). */
.dm-switcher {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.dm-switcher-label {
  color: var(--dsw-alias-label-secondary, #5f6368);
  white-space: nowrap;
}
.dm-switcher-select {
  min-width: 0;
  max-width: 260px;
  padding: 2px 6px;
  border: 0.5px solid var(--dsw-alias-border-l4, rgba(0, 0, 0, 0.18));
  border-radius: var(--dsw-radius-md, 8px);
  background: var(--dsw-alias-bg-base, #ffffff);
  color: var(--dsw-alias-label-primary, #1f2023);
  font-family: inherit;
  font-size: 13px;
  line-height: 20px;
}
.dm-switcher-select:disabled {
  opacity: 0.55;
  cursor: default;
}
.dm-switcher-note {
  color: var(--dsw-alias-label-tertiary, #8a8f99);
  font-size: 12px;
  white-space: nowrap;
}
.dm-switcher-reset {
  padding: 2px 8px;
  border: 0;
  border-radius: var(--dsw-radius-md, 8px);
  background: transparent;
  color: var(--dsw-alias-label-secondary, #5f6368);
  font-family: inherit;
  font-size: 12px;
  line-height: 20px;
  cursor: pointer;
}
.dm-switcher-reset:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(0, 0, 0, 0.06)); }
.dm-toolbar-actions .dm-switcher-label { display: none; }
/* One-line notice in the sidebar tab while documents belong to the conversation view. */
.dm-hint {
  flex: none;
  box-sizing: border-box;
  padding: 6px 10px;
  border-bottom: 0.5px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.08));
  background: var(--dsw-alias-bg-layer-2, #eef0f3);
  color: var(--dsw-alias-label-secondary, #5f6368);
  font-size: 12px;
  line-height: 18px;
}
/* Conversation view ------------------------------------------------------- */
.dm-conversation {
  display: flex;
  flex-direction: column;
  /* The host leaves the active view area unconstrained (flex: 1 0 auto,
     min-height: auto), so "height: 100%" has no box to resolve against. The
     conversation scroll container publishes the visible band's real height
     through this variable; hosts without it fall back to 100%. */
  /* The composer sits in the same scroll body and sticks to its floor, so
     the view takes the viewport minus that band: nothing scrolls, the composer
     stays visible below the document. */
  height: calc(var(--dsh-conversation-viewport-height, 100%) - var(--dsh-composer-height, 0px));
  flex: none;
  /* Safety net: a shell that has not published the viewport height yet must
     still show the view instead of collapsing it to nothing. */
  min-height: 320px;
  box-sizing: border-box;
  overflow: hidden;
  background: var(--dsw-alias-bg-base, #ffffff);
  color: var(--dsw-alias-label-primary, #1f2023);
  font-family: inherit;
  font-size: 13px;
  line-height: 20px;
}
.dm-conversation > .dm-pane {
  flex: 1 1 auto;
  min-height: 0;
}
.dm-toolbar {
  display: flex;
  flex: none;
  align-items: center;
  gap: 8px;
  min-width: 0;
  box-sizing: border-box;
  padding: 6px 10px;
  border-bottom: 0.5px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.08));
  background: var(--dsw-alias-bg-layer-1, #f6f7f9);
  font-size: 12px;
  line-height: 20px;
}
.dm-toolbar-title {
  flex: none;
  font-weight: 500;
  color: var(--dsw-alias-label-primary, #1f2023);
}
.dm-toolbar-path {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--dsw-alias-label-secondary, #5f6368);
}
.dm-toolbar-actions {
  flex: none;
  display: inline-flex;
  gap: 6px;
}
.dm-toolbar-actions .dm-button {
  padding: 2px 8px;
  font-size: 12px;
}
.dm-picker {
  display: flex;
  gap: 8px;
  margin: 8px 0 0;
}
.dm-picker .dm-button { flex: none; }
.dm-input {
  flex: 1 1 auto;
  min-width: 0;
  padding: 4px 8px;
  border: 0.5px solid var(--dsw-alias-border-l4, rgba(0, 0, 0, 0.18));
  border-radius: var(--dsw-radius-md, 8px);
  background: var(--dsw-alias-bg-base, #ffffff);
  color: var(--dsw-alias-label-primary, #1f2023);
  font-family: inherit;
  font-size: 13px;
  line-height: 20px;
}
.dm-input:focus-visible {
  outline: 2px solid var(--dsw-alias-state-business-primary, #4d6bfe);
  outline-offset: -1px;
}
.dm-card-issue {
  margin: 8px 0 0;
  color: var(--dsw-alias-state-error-primary, #d93025);
  font-size: 12px;
  line-height: 18px;
}
.dm-card-section {
  margin: 12px 0 6px;
  color: var(--dsw-alias-label-secondary, #5f6368);
  font-size: 12px;
  line-height: 18px;
}
.dm-recent {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.dm-chip {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  padding: 3px 10px;
  border: 0.5px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.08));
  border-radius: var(--dsw-radius-md, 8px);
  background: transparent;
  color: var(--dsw-alias-label-secondary, #5f6368);
  font-family: inherit;
  font-size: 12px;
  line-height: 18px;
  cursor: pointer;
}
.dm-chip:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(0, 0, 0, 0.06)); }
.dm-frame {
  display: block;
  flex: 1 1 auto;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  border: 0;
  background: var(--dsw-alias-bg-base, #ffffff);
  /* Own compositing layer: a large iframe inside a scrolled, sticky-positioned
     container otherwise may keep its blank first layer on screen until an
     unrelated repaint (seen as a white rectangle in Electron). */
  transform: translateZ(0);
  backface-visibility: hidden;
}
/* Shown while the frame boots but the document text is still being read. */
.dm-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--dsw-alias-bg-base, #ffffff);
}
.dm-status {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  box-sizing: border-box;
  height: 100%;
  min-height: 120px;
  padding: 24px;
  color: var(--dsw-alias-label-secondary, #5f6368);
  font-size: 13px;
  line-height: 20px;
  text-align: center;
}
.dm-status-error { color: var(--dsw-alias-state-error-primary, #d93025); }
.dm-card {
  box-sizing: border-box;
  max-width: 420px;
  padding: 16px;
  border: 0;
  border-radius: var(--dsw-radius-md, 8px);
  background: var(--dsw-alias-bg-layer-1, #f6f7f9);
  box-shadow: var(--dsw-elevation-panel, none);
  text-align: left;
}
.dm-card-title {
  margin: 0 0 6px;
  font-size: 14px;
  line-height: 22px;
  font-weight: 500;
}
.dm-card-detail {
  margin: 0 0 8px;
  color: var(--dsw-alias-label-secondary, #5f6368);
}
.dm-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
}
.dm-button {
  display: inline-flex;
  align-items: center;
  padding: 4px 10px;
  border: 0.5px solid var(--dsw-alias-border-l4, rgba(0, 0, 0, 0.18));
  border-radius: var(--dsw-radius-md, 8px);
  background: var(--dsw-alias-bg-layer-1, #f6f7f9);
  color: var(--dsw-alias-label-primary, #1f2023);
  font-family: inherit;
  font-size: 13px;
  line-height: 20px;
  cursor: pointer;
}
.dm-button:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(0, 0, 0, 0.06)); }
.dm-native-frame {
  flex: 1;
  width: 100%;
  height: 100%;
  min-height: 0;
  border: 0;
  background: var(--dsw-alias-bg-base, #ffffff);
}
.dm-native-image {
  display: flex;
  align-items: flex-start;
  justify-content: center;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  padding: 16px;
  overflow: auto;
  background: var(--dsw-alias-bg-base, #ffffff);
}
.dm-native-image img {
  max-width: 100%;
  height: auto;
  object-fit: contain;
}
.dm-native-actions {
  flex: none;
  justify-content: flex-end;
  margin: 0;
  padding: 6px 10px;
  border-top: 0.5px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.08));
}
.dm-native-actions a { text-decoration: none; }

/* Segmented control: the two-choice "渲染位置" switch shared by the tab
   toolbar, the conversation view and the settings card. */
.dm-segmented {
  display: inline-flex;
  flex: none;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  min-width: 0;
  color: var(--dsw-alias-label-secondary, #5f6368);
  font-size: 13px;
  line-height: 20px;
}
.dm-segmented-label { white-space: nowrap; }
.dm-segment {
  padding: 2px 10px;
  border: 0.5px solid var(--dsw-alias-border-l4, rgba(0, 0, 0, 0.18));
  border-radius: var(--dsw-radius-md, 8px);
  background: var(--dsw-alias-bg-base, #ffffff);
  color: var(--dsw-alias-label-primary, #1f2023);
  font-family: inherit;
  font-size: 13px;
  line-height: 20px;
  cursor: pointer;
}
.dm-segment + .dm-segment { margin-left: -6px; }
.dm-segment:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover, rgba(0, 0, 0, 0.06));
}
.dm-segment[aria-pressed="true"],
.dm-segment[aria-checked="true"],
.dm-segment.is-on {
  background: var(--dsw-alias-bg-layer-1, #f6f7f9);
  border-color: var(--dsw-alias-label-primary, #1f2023);
  font-weight: 500;
}
.dm-segment:disabled { cursor: default; opacity: 0.6; }
.dm-segmented-status {
  color: var(--dsw-alias-label-secondary, #5f6368);
  white-space: nowrap;
}
.dm-segmented-status.dm-segmented-status-failed {
  color: var(--dsw-alias-state-error-primary, #d93025);
}
/* The card on the bundle's page (settings → plugins → docu.md). */
.dm-settings {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 12px 0;
  font-size: 13px;
  line-height: 20px;
}
.dm-settings-lead {
  margin: 0;
  color: var(--dsw-alias-label-secondary, #5f6368);
}
.dm-settings-row {
  display: grid;
  grid-template-columns: minmax(120px, 200px) minmax(0, 1fr);
  gap: 4px 16px;
  align-items: center;
}
.dm-settings-label { font-weight: 500; }
.dm-settings-help {
  grid-column: 2;
  color: var(--dsw-alias-label-secondary, #5f6368);
}
.dm-select {
  justify-self: start;
  padding: 2px 8px;
  border: 0.5px solid var(--dsw-alias-border-l4, rgba(0, 0, 0, 0.18));
  border-radius: var(--dsw-radius-md, 8px);
  background: var(--dsw-alias-bg-base, #ffffff);
  color: var(--dsw-alias-label-primary, #1f2023);
  font-family: inherit;
  font-size: 13px;
  line-height: 20px;
}
.dm-check {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
.dm-tag {
  margin-left: 6px;
  padding: 0 6px;
  border-radius: var(--dsw-radius-md, 8px);
  background: var(--dsw-alias-bg-layer-1, #f6f7f9);
  color: var(--dsw-alias-label-secondary, #5f6368);
  font-size: 12px;
  font-weight: 400;
  white-space: nowrap;
}
.dm-tag-overridden { color: var(--dsw-alias-label-primary, #1f2023); }
.dm-settings-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.dm-button-primary {
  background: var(--dsw-alias-label-primary, #1f2023);
  color: var(--dsw-alias-bg-base, #ffffff);
  border-color: transparent;
}
.dm-button:disabled { cursor: default; opacity: 0.5; }
.dm-settings-status { color: var(--dsw-alias-label-secondary, #5f6368); }
.dm-settings-status.dm-settings-status-failed {
  color: var(--dsw-alias-state-error-primary, #d93025);
}
.dm-settings-summary { margin: 0; }
.dm-card-footer {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  margin-top: 12px;
}

.dm-error-detail {
  margin: 0;
  padding: 8px 10px;
  border-radius: var(--dsw-alias-radius-small, 6px);
  background: var(--dsw-alias-bg-subtle, rgba(127, 127, 127, 0.12));
  color: var(--dsw-alias-label-primary, inherit);
  font: 12px / 1.5 var(--dsw-alias-font-family-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
  white-space: pre-wrap;
  word-break: break-word;
  user-select: text;
}
`;
		/**
		* Inject the tab stylesheet.
		* @returns the disposer that removes the style node when the plugin unloads.
		*/
		function injectStyles() {
			const tag = document.createElement("style");
			tag.dataset.plugin = PLUGIN_ID;
			tag.textContent = CSS;
			document.head.appendChild(tag);
			return () => {
				tag.remove();
			};
		}
		// src/client/index.ts
		/** Services the client half uses; `configForms` edits the plugin's own config. */
		const inject = [
			"slots",
			"locale",
			"sidebarRightTabs",
			"sidebarRight",
			"documentPreviews",
			"configForms"
		];
		/**
		* Add `<link rel="preload">` hints for the viewer bundle so the first open
		* does not wait for it. The iframe itself is not created until a document
		* actually opens.
		*
		* @param assetVersion - version segment from `/api/options`.
		* @returns disposer that removes the preload hints.
		*/
		function preloadViewer(assetVersion) {
			const hints = [];
			const assets = [[`${VIEWER_PREFIX}/${assetVersion}/viewer.js`, "script"], [`${VIEWER_PREFIX}/${assetVersion}/styles.css`, "style"]];
			for (const [href, as] of assets) {
				const link = document.createElement("link");
				link.rel = "preload";
				link.as = as;
				link.href = href;
				link.dataset.plugin = PLUGIN_ID;
				document.head.appendChild(link);
				hints.push(link);
			}
			return () => {
				for (const link of hints) link.remove();
			};
		}
		/**
		* Mount the browser half.
		*
		* `/api/options` seeds the settings with what the host half resolved (the
		* config form answers a moment later). Failure of the request falls back to
		* the defaults, never to a takeover.
		*
		* @param ctx - client root context.
		*/
		function apply(ctx) {
			ctx.effect(() => ctx.locale.register(LOCALE_NAMESPACE, {
				zh,
				en
			}), `${PLUGIN_ID}: dictionaries`);
			ctx.effect(() => injectStyles());
			ctx.effect(() => installErrorReporting(), `${PLUGIN_ID}: error reporting`);
			ctx.effect(() => {
				const controller = new AbortController();
				let cancelled = false;
				report("client.apply");
				let disposePreload;
				let unsubscribe;
				let disposeSettings;
				let coreKey = "";
				let disposeCore;
				let viewOn;
				let disposeView;
				loadPreviewOptionsSafe(controller.signal).then((options) => {
					if (cancelled) return;
					report("client.options", { ...options });
					disposePreload = preloadViewer(options.assetVersion);
					const settings = createSettingsController(ctx, {
						mode: options.mode,
						surface: options.surface,
						priority: options.priority,
						rememberChoice: options.rememberChoice
					});
					disposeSettings = () => settings.dispose();
					const step = (label, run) => {
						try {
							run();
						} catch (error) {
							report("client.stepError", {
								label,
								error
							});
						}
					};
					step("settings card", () => registerSettingsCard(ctx, settings));
					let actions;
					step("viewer actions", () => {
						actions = createViewerActions(ctx, settings, options);
					});
					const apply = (values) => {
						report("client.plan", { ...values });
						const coreNext = `${values.mode}:${values.priority}`;
						if (coreNext !== coreKey) {
							coreKey = coreNext;
							disposeCore?.();
							step("core", () => {
								disposeCore = registerCore(ctx, {
									...options,
									mode: values.mode,
									priority: values.priority
								}, actions);
							});
							report("client.core", {
								key: coreNext,
								registered: disposeCore !== void 0
							});
						}
						const viewNext = wantsConversationView(values);
						if (viewNext !== viewOn) {
							viewOn = viewNext;
							disposeView?.();
							step("view", () => {
								disposeView = viewNext ? registerConversationView(ctx, actions) : void 0;
							});
							report("client.view", {
								on: viewNext,
								registered: disposeView !== void 0
							});
						}
					};
					apply(settings.getSnapshot().values);
					let previous = settings.getSnapshot();
					unsubscribe = settings.subscribe(() => {
						const next = settings.getSnapshot();
						if (sameSettings(previous, next)) return;
						previous = next;
						apply(next.values);
					});
				});
				return () => {
					cancelled = true;
					controller.abort();
					report("client.dispose");
					unsubscribe?.();
					disposeView?.();
					disposeCore?.();
					disposeSettings?.();
					disposePreload?.();
				};
			}, `${PLUGIN_ID}: tab registration`);
		}
		/**
		* `loadPreviewOptions` that never rejects: an unreachable host half means
		* "claim nothing", which is what the fallback options say.
		*
		* @param signal - abort signal of the mounting effect.
		* @returns the host's options, or the fallbacks.
		*/
		async function loadPreviewOptionsSafe(signal) {
			try {
				return await loadPreviewOptions(globalThis.fetch, signal);
			} catch {
				return { ...FALLBACK_OPTIONS };
			}
		}
		exports.apply = apply;
		exports.inject = inject;
		return module.exports;
	}
});

//# sourceMappingURL=client.js.map