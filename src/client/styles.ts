/**
 * The one stylesheet the tab bodies inject.
 *
 * Slot components render inside host-owned markup, so scope comes from a
 * `dm-` prefix rather than a root element. Colours are host theme aliases;
 * geometry follows the host's 12/13/14px type scale.
 *
 * @module dsh-plugin-zn-documd/client/styles
 */

import { PLUGIN_ID } from '../shared/contract'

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
`

/**
 * Inject the tab stylesheet.
 * @returns the disposer that removes the style node when the plugin unloads.
 */
export function injectStyles(): () => void {
  const tag = document.createElement('style')
  tag.dataset.plugin = PLUGIN_ID
  tag.textContent = CSS
  document.head.appendChild(tag)
  return () => {
    tag.remove()
  }
}
