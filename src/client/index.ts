/**
 * Client half of the plugin.
 *
 * Everything here runs in dsh's web shell. The plugin's settings (mode /
 * surface / priority / rememberChoice) live in the host's config layers and
 * are edited through `ctx.configForms`; this module turns them into
 * registrations and re-registers when they change, because a tab type's rank
 * cannot change after registration:
 *
 * - the core plan (tab types, bodies, entry points) follows `mode` +
 *   `priority`;
 * - the "文档" conversation view follows `surface` on its own, so switching the
 *   render location adds or removes the chip without touching the rest.
 *
 * Dependency rule: no `node:` imports; dsh client packages `import type` only
 * (they merge the slot / context tables); runtime externals are react only.
 *
 * @module dsh-plugin-zn-documd/client
 */

import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-client-ui-plugin-manager/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type {} from '@deepseek-ai/dsh-client-ui-sidebar-right/client'
import type {} from '@deepseek-ai/dsh-client-ui-settings/client'
import type {} from '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/client'
import { PLUGIN_ID, VIEWER_PREFIX } from '../shared/contract'
import { LOCALE_NAMESPACE, en, zh } from './locales'
import { FALLBACK_OPTIONS, type PreviewOptions, loadPreviewOptions } from './options'
import {
  createViewerActions,
  registerConversationView,
  registerCore,
  registerSettingsCard,
  wantsConversationView,
} from './registration'
import { createSettingsController, sameSettings, type SettingsValues } from './settings'
import { installErrorReporting, report } from './telemetry'
import { injectStyles } from './styles'

/** Services the client half uses; `configForms` edits the plugin's own config. */
export const inject = [
  'slots',
  'locale',
  'sidebarRightTabs',
  'sidebarRight',
  'documentPreviews',
  'configForms',
] as const

/**
 * Add `<link rel="preload">` hints for the viewer bundle so the first open
 * does not wait for it. The iframe itself is not created until a document
 * actually opens.
 *
 * @param assetVersion - version segment from `/api/options`.
 * @returns disposer that removes the preload hints.
 */
function preloadViewer(assetVersion: string): () => void {
  const hints: HTMLLinkElement[] = []
  const assets: ReadonlyArray<readonly [string, string]> = [
    [`${VIEWER_PREFIX}/${assetVersion}/viewer.js`, 'script'],
    [`${VIEWER_PREFIX}/${assetVersion}/styles.css`, 'style'],
  ]
  for (const [href, as] of assets) {
    const link = document.createElement('link')
    link.rel = 'preload'
    link.as = as
    link.href = href
    link.dataset.plugin = PLUGIN_ID
    document.head.appendChild(link)
    hints.push(link)
  }
  return () => {
    for (const link of hints) link.remove()
  }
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
export function apply(ctx: Context): void {
  ctx.effect(
    () => ctx.locale.register(LOCALE_NAMESPACE, { zh, en }),
    `${PLUGIN_ID}: dictionaries`,
  )
  ctx.effect(() => injectStyles())
  ctx.effect(() => installErrorReporting(), `${PLUGIN_ID}: error reporting`)

  ctx.effect(() => {
    const controller = new AbortController()
    let cancelled = false
    report('client.apply')
    let disposePreload: (() => void) | undefined
    let unsubscribe: (() => void) | undefined
    let disposeSettings: (() => void) | undefined
    let coreKey = ''
    let disposeCore: (() => void) | undefined
    let viewOn: boolean | undefined
    let disposeView: (() => void) | undefined
    void loadPreviewOptionsSafe(controller.signal).then((options) => {
      if (cancelled) return
      report('client.options', { ...options })
      disposePreload = preloadViewer(options.assetVersion)

      const settings = createSettingsController(ctx, {
        mode: options.mode,
        surface: options.surface,
        priority: options.priority,
        rememberChoice: options.rememberChoice,
      })
      disposeSettings = () => settings.dispose()

      // One failing step must not take the others down: a plugin whose tab
      // types registered but whose view did not still opens documents.
      const step = (label: string, run: () => void): void => {
        try {
          run()
        } catch (error) {
          report('client.stepError', { label, error })
        }
      }
      // The card is how the user turns the viewer on; it needs no plan.
      step('settings card', () => registerSettingsCard(ctx, settings))

      // Every registration shares one set of navigation helpers; the settings
      // are read live through it, so it survives re-planning.
      let actions!: ReturnType<typeof createViewerActions>
      step('viewer actions', () => {
        actions = createViewerActions(ctx, settings, options)
      })

      // ids of slots and types must be free before they register again, so a
      // change always tears the previous registration down first.
      const apply = (values: SettingsValues): void => {
        report('client.plan', { ...values })
        const coreNext = `${values.mode}:${values.priority}`
        if (coreNext !== coreKey) {
          coreKey = coreNext
          disposeCore?.()
          step('core', () => {
            disposeCore = registerCore(ctx, { ...options, mode: values.mode, priority: values.priority }, actions)
          })
          report('client.core', { key: coreNext, registered: disposeCore !== undefined })
        }
        const viewNext = wantsConversationView(values)
        if (viewNext !== viewOn) {
          viewOn = viewNext
          disposeView?.()
          step('view', () => {
            disposeView = viewNext ? registerConversationView(ctx, actions) : undefined
          })
          report('client.view', { on: viewNext, registered: disposeView !== undefined })
        }
      }
      apply(settings.getSnapshot().values)
      let previous = settings.getSnapshot()
      unsubscribe = settings.subscribe(() => {
        const next = settings.getSnapshot()
        if (sameSettings(previous, next)) return
        previous = next
        apply(next.values)
      })
    })
    return () => {
      cancelled = true
      controller.abort()
      report('client.dispose')
      unsubscribe?.()
      disposeView?.()
      disposeCore?.()
      disposeSettings?.()
      disposePreload?.()
    }
  }, `${PLUGIN_ID}: tab registration`)
}

/**
 * `loadPreviewOptions` that never rejects: an unreachable host half means
 * "claim nothing", which is what the fallback options say.
 *
 * @param signal - abort signal of the mounting effect.
 * @returns the host's options, or the fallbacks.
 */
async function loadPreviewOptionsSafe(signal: AbortSignal): Promise<PreviewOptions> {
  try {
    return await loadPreviewOptions(globalThis.fetch, signal)
  } catch {
    return { ...FALLBACK_OPTIONS }
  }
}
