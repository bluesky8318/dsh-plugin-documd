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

import { Component, Fragment, type ErrorInfo, type ReactNode } from 'react'
import type { DocumdTranslate } from './document-frame'
import { MessageCard } from './panes'
import { report } from './telemetry'

/** Props of {@link DocumdBoundary}. */
export interface DocumdBoundaryProps {
  /** Where the child is shown; recorded with the report. */
  readonly where: 'view' | 'tab' | 'document'
  readonly t: DocumdTranslate
  readonly children: ReactNode
}

interface BoundaryState {
  readonly error: Error | undefined
  readonly attempt: number
}

/** Keep the failure of one render local and readable instead of blanking the host surface. */
export class DocumdBoundary extends Component<DocumdBoundaryProps, BoundaryState> {
  override state: BoundaryState = { error: undefined, attempt: 0 }

  static getDerivedStateFromError(error: unknown): Partial<BoundaryState> | null {
    return { error: error instanceof Error ? error : new Error(String(error)) }
  }

  override componentDidCatch(error: unknown, info: ErrorInfo): void {
    report('client.renderError', {
      where: this.props.where,
      error,
      componentStack: info.componentStack ?? null,
      attempt: this.state.attempt,
    })
  }

  override render(): ReactNode {
    const { error } = this.state
    if (error === undefined) {
      // `attempt` keys the child so a retry starts from a fresh mount.
      return <Fragment key={this.state.attempt}>{this.props.children}</Fragment>
    }
    const { t } = this.props
    return (
      <div className="dm-pane" data-documd-boundary={this.props.where}>
        <MessageCard title={t('error.title')} detail={t('error.detail')}>
          <pre className="dm-error-detail">{error.message}</pre>
          <button
            type="button"
            className="dm-button"
            onClick={() => this.setState(({ attempt }) => ({ error: undefined, attempt: attempt + 1 }))}
          >
            {t('viewer.retry')}
          </button>
        </MessageCard>
      </div>
    )
  }
}
