/**
 * Copy for the tab bodies, the conversation view and the settings card. Every
 * string a user can see lives here; the `locale` option on each slot
 * registration turns these dictionaries into the typed `t` seat.
 *
 * @module dsh-plugin-zn-documd/client/locales
 */

/** Locale namespace of the browser half (also the `locale` option on registrations). */
export const LOCALE_NAMESPACE = 'documd'

/** Keys used by the tab bodies, the conversation view and the settings. */
export type DocumdLocaleKey =
  | 'viewer.loading'
  | 'viewer.error'
  | 'viewer.retry'
  | 'viewer.outsideWorkspace'
  | 'viewer.stalled'
  | 'error.title'
  | 'error.detail'
  | 'switch.label'
  | 'switch.current'
  | 'switch.reset'
  | 'switch.resetHelp'
  | 'switch.none'
  | 'switch.failed'
  | 'native.openExternal'
  | 'native.pdf'
  | 'unsupported.title'
  | 'unsupported.detail'
  | 'unsupported.binary'
  | 'unsupported.install'
  | 'unsupported.useViewer'
  | 'conversation.hint'
  | 'view.title'
  | 'view.emptyTitle'
  | 'view.emptyDetail'
  | 'view.pickPlaceholder'
  | 'view.pickSubmit'
  | 'view.unsupportedPath'
  | 'view.recent'
  | 'view.openInSidebar'
  | 'view.refresh'
  | 'view.close'
  | 'surface.label'
  | 'surface.conversation'
  | 'surface.sidebar'
  | 'surface.toggleHelp'
  | 'surface.writing'
  | 'surface.writeFailed'
  | 'surface.readonly'
  | 'settings.summary'
  | 'settings.surface'
  | 'settings.surfaceHelp'
  | 'settings.mode'
  | 'mode.manual'
  | 'mode.auto'
  | 'mode.off'
  | 'mode.manualHelp'
  | 'mode.autoHelp'
  | 'mode.offHelp'
  | 'settings.priority'
  | 'settings.priorityHelp'
  | 'priority.extension'
  | 'priority.builtin'
  | 'priority.fallback'
  | 'settings.rememberChoice'
  | 'settings.rememberChoiceHelp'
  | 'settings.save'
  | 'settings.reset'
  | 'settings.saving'
  | 'settings.saved'
  | 'settings.saveFailed'
  | 'settings.unavailable'
  | 'settings.loading'
  | 'settings.overridden'
  | 'settings.inherited'
  | 'settings.where'
  | 'action.read'
  | 'action.failed'

/** English copy. */
export const en: Record<DocumdLocaleKey, string> = {
  'viewer.loading': 'Rendering with docu.md…',
  'viewer.error': 'Preview failed: {message}',
  'viewer.retry': 'Retry',
  'error.title': 'docu.md could not draw this part',
  'error.detail': 'The error was recorded. Retry, or switch the render location.',
  'viewer.stalled': 'The viewer did not finish rendering in time.',
  'viewer.outsideWorkspace': 'Preview failed: {message}. Files are only read inside the workspaces dsh reports for this request. Allowed now: {roots}. Open the file from its own session, or add its folder to the plugin setting workspaceRoot.',
  'switch.label': 'Preview with',
  'switch.current': 'docu.md (this plugin)',
  'switch.reset': 'Reset default',
  'switch.resetHelp': 'Forget the remembered choice for this extension; docu.md opens it again.',
  'switch.none': 'No other viewer',
  'switch.failed': 'That viewer is no longer available; the remembered choice was cleared.',
  'native.openExternal': 'Open in a new tab',
  'native.pdf': 'PDF preview',
  'unsupported.title': 'This file type is not previewed yet',
  'unsupported.detail': '{ext} files need a dedicated viewer.',
  'unsupported.binary': 'This file is binary and has no registered previewer.',
  'unsupported.install': 'Install dsh-docx, dsh-pptx or dsh-opensheet-sidebar to open it in the sidebar.',
  'unsupported.useViewer': 'Open with {title}',
  'conversation.hint': 'Documents render in the conversation view. Switch to the "{view}" view in the header and files opened from now on render there.',
  'view.title': 'Document',
  'view.emptyTitle': 'Read documents in the conversation view',
  'view.emptyDetail': 'No document is open in this session. Open a Markdown, code or diagram file (file tree → right-click → "Read with docu.md", or a chat file link) and it renders here; or type a workspace path below.',
  'view.pickPlaceholder': 'Path of this session\'s workspace, e.g. README.md or /abs/path/file.md',
  'view.pickSubmit': 'Open',
  'view.unsupportedPath': '{path} is not a file this view renders (Markdown, code and diagram files only).',
  'view.recent': 'Recent',
  'view.openInSidebar': 'Open in the right sidebar',
  'view.refresh': 'Refresh',
  'view.close': 'Close',
  'surface.label': 'Render in',
  'surface.conversation': 'Conversation view',
  'surface.sidebar': 'Right sidebar',
  'surface.toggleHelp': 'This changes the plugin setting (Settings → Plugins → Zn docu.md Preview) and applies to every session.',
  'surface.writing': 'Saving…',
  'surface.writeFailed': 'The setting could not be saved.',
  'surface.readonly': 'The plugin settings cannot be changed here.',
  'settings.summary': 'Render in: {surface} · Mode: {mode}',
  'settings.surface': 'Render documents in',
  'settings.surfaceHelp': 'Conversation view: a "Document" view beside Chat in the session area; a file opened while that view is showing renders there and its sidebar tab closes. Right sidebar: always a tab in the right column.',
  'settings.mode': 'Open files with',
  'mode.manual': 'Manual (default)',
  'mode.auto': 'Automatic',
  'mode.off': 'Off',
  'mode.manualHelp': 'Does not take over file clicks. docu.md is reachable from the "Document" view, the file tree menu ("Read with docu.md") and the host preview\'s "打开方式" list.',
  'mode.autoHelp': 'Takes over clicks on Markdown, code, diagram, PDF and image files at the priority below, ahead of other viewers when set to "extension".',
  'mode.offHelp': 'Registers nothing; the plugin is effectively disabled.',
  'settings.priority': 'Priority',
  'settings.priorityHelp': 'Only in automatic mode. extension outranks other extensions (such as dsh-better-sidebar\'s editor); builtin yields to them and beats dsh\'s own text preview; fallback only handles what nothing else claims.',
  'priority.extension': 'extension — above other extensions',
  'priority.builtin': 'builtin — below other extensions, above dsh\'s own',
  'priority.fallback': 'fallback — only what nothing else claims',
  'settings.rememberChoice': 'Remember the "Preview with" choice per extension',
  'settings.rememberChoiceHelp': 'Stored in the browser (localStorage); a remembered viewer reopens that file type until reset.',
  'settings.save': 'Save',
  'settings.reset': 'Revert',
  'settings.saving': 'Saving…',
  'settings.saved': 'Saved',
  'settings.saveFailed': 'The host rejected the write; the values were reloaded.',
  'settings.unavailable': 'The plugin settings are not reachable in this client, so they cannot be edited here.',
  'settings.loading': 'Loading the plugin settings…',
  'settings.overridden': 'changed from the default',
  'settings.inherited': 'default',
  'settings.where': 'Where documents open: the "Document" view in the session area, or a tab in the right sidebar.',
  'action.read': 'Read with docu.md',
  'action.failed': 'docu.md could not open the file: {message}',
}

/** Simplified Chinese copy. */
export const zh: Record<DocumdLocaleKey, string> = {
  'viewer.loading': '正在用 docu.md 渲染…',
  'viewer.error': '预览失败：{message}',
  'viewer.retry': '重试',
  'error.title': 'docu.md 这一块没能画出来',
  'error.detail': '错误已记录。可以重试，或切换渲染位置。',
  'viewer.stalled': '查看器没有在规定时间内完成渲染，已停止等待。',
  'viewer.outsideWorkspace': '预览失败：{message}.文件只在 dsh 为本次请求报告的工作区里读取，当前允许的目录：{roots}。请在文件所属的会话里打开它，或在插件配置的 workspaceRoot 里加上该目录。',
  'switch.label': '预览方式',
  'switch.current': 'docu.md（本插件）',
  'switch.reset': '恢复默认',
  'switch.resetHelp': '忘记为这个扩展名记住的选择，之后一直用 docu.md 打开。',
  'switch.none': '没有其它查看器',
  'switch.failed': '该查看器已不可用，已清除记住的选择。',
  'native.openExternal': '在新标签页打开',
  'native.pdf': 'PDF 预览',
  'unsupported.title': '暂不支持预览该文件类型',
  'unsupported.detail': '{ext} 文件需要专用预览器。',
  'unsupported.binary': '这是二进制文件，没有注册的预览器。',
  'unsupported.install': '安装 dsh-docx、dsh-pptx 或 dsh-opensheet-sidebar 后可在右侧栏打开。',
  'unsupported.useViewer': '用 {title} 打开',
  'conversation.hint': '文档在会话视图里渲染。在顶部切换到「{view}」视图后，新打开的文件会在那里渲染。',
  'view.title': '文档',
  'view.emptyTitle': '在会话视图里阅读文档',
  'view.emptyDetail': '当前会话还没有打开的文档。在文件树里右键 Markdown / 代码 / 图表文件选「用 docu.md 阅读」，或点击对话里的文件链接，文档会在这里渲染；也可以在下面输入工作区路径。',
  'view.pickPlaceholder': '本会话工作区里的路径，如 README.md 或 /abs/path/file.md',
  'view.pickSubmit': '打开',
  'view.unsupportedPath': '{path} 不是本视图能渲染的文件（仅支持 Markdown / 代码 / 图表）。',
  'view.recent': '最近打开',
  'view.openInSidebar': '在右侧栏打开',
  'view.refresh': '刷新',
  'view.close': '关闭',
  'surface.label': '渲染位置',
  'surface.conversation': '会话视图',
  'surface.sidebar': '右侧栏',
  'surface.toggleHelp': '修改的是插件配置（设置 → 插件 → Zn docu.md 预览），对所有会话生效。',
  'surface.writing': '正在保存…',
  'surface.writeFailed': '设置没有保存成功。',
  'surface.readonly': '这里不能修改插件配置。',
  'settings.summary': '渲染位置：{surface} · 打开方式：{mode}',
  'settings.surface': '文档渲染在哪里',
  'settings.surfaceHelp': '会话视图：会话区域顶部多一个「文档」视图，该视图显示时打开的文件直接在里面渲染，右侧栏标签页自动收起。右侧栏：始终在右侧栏开标签页。',
  'settings.mode': '文件点击由谁打开',
  'mode.manual': '手动（默认）',
  'mode.auto': '自动',
  'mode.off': '关闭',
  'mode.manualHelp': '不接管文件点击。docu.md 的入口：会话顶部的「文档」视图、文件树右键菜单「用 docu.md 阅读」、官方预览的「打开方式」下拉。',
  'mode.autoHelp': '按下面的优先级接管 Markdown / 代码 / 图表 / PDF / 图片的文件点击；设为 extension 时排在其它插件（如 dsh-better-sidebar 的编辑器）前面。',
  'mode.offHelp': '不注册任何入口，等于停用本插件。',
  'settings.priority': '优先级',
  'settings.priorityHelp': '仅自动模式有效。extension 压过其它 extension 档的插件（如 dsh-better-sidebar 的编辑器）；builtin 让着它们、但压过官方文本预览；fallback 只接没人认领的。',
  'priority.extension': 'extension —— 排在其它插件前面',
  'priority.builtin': 'builtin —— 让着其它插件，压过官方预览',
  'priority.fallback': 'fallback —— 只接没人认领的',
  'settings.rememberChoice': '按扩展名记住「预览方式」的选择',
  'settings.rememberChoiceHelp': '存在浏览器 localStorage 里；记住后同一扩展名一直用所选查看器打开，直到恢复默认。',
  'settings.save': '保存',
  'settings.reset': '还原',
  'settings.saving': '正在保存…',
  'settings.saved': '已保存',
  'settings.saveFailed': '宿主拒绝了写入，已重新载入当前值。',
  'settings.unavailable': '当前客户端连不上插件配置，这里无法修改。',
  'settings.loading': '正在读取插件配置…',
  'settings.overridden': '已改过默认值',
  'settings.inherited': '默认值',
  'settings.where': '文档在哪里打开：会话区域的「文档」视图，还是右侧栏的标签页。',
  'action.read': '用 docu.md 阅读',
  'action.failed': 'docu.md 打开文件失败：{message}',
}

declare module '@deepseek-ai/dsh-client-ui-slots' {
  interface LocaleNamespaceMap {
    /** Copy contributed by this plugin's browser half. */
    documd: DocumdLocaleKey
  }
}
