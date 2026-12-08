import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { BTN_LINE, formatDay } from '../admin/live-ui'
import type { AgentTokenView } from '../../services/panelExtrasService'
import { tokenState } from '../../utils/tenantPanel'
import { panelExtras } from '../../content/es'

/** Tokens existentes: solo se muestra su prefijo; los activos se pueden revocar. */
@Component({
  selector: 'bva-panel-token-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <ul class="m-0 grid list-none gap-2 p-0">
      @for (token of tokens(); track token.id) {
        <li class="flex flex-wrap items-center justify-between gap-3 rounded-md border border-edge p-3 text-sm">
          <span class="flex min-w-0 flex-col">
            <span class="font-semibold wrap-break-word">{{ token.name }}</span>
            <span class="font-mono text-xs text-dim">bva_agt_{{ token.prefix }}_…</span>
            <span class="text-xs text-dim">
              {{ token.agents.join(', ') }} · {{ text.expires(day(token.expiresAt)) }} ·
              {{ token.lastUsedAt ? text.lastUsed(day(token.lastUsedAt)) : text.neverUsed }}
            </span>
          </span>
          <span class="flex items-center gap-2">
            <span class="rounded-full bg-subtle px-2.5 py-0.5 text-xs font-semibold">{{ stateLabel(token) }}</span>
            @if (stateOf(token) === 'active') {
              <button type="button" [disabled]="busy()" (click)="revoke.emit(token.id)" [attr.aria-label]="text.revoke + ' ' + token.name" [class]="line">{{ text.revoke }}</button>
            }
          </span>
        </li>
      }
    </ul>
  `,
})
export class PanelTokenList {
  readonly tokens = input.required<readonly AgentTokenView[]>()
  readonly busy = input.required<boolean>()
  readonly revoke = output<string>()
  protected readonly text = panelExtras.tokens
  protected readonly line = BTN_LINE
  protected readonly day = formatDay
  protected readonly stateOf = tokenState
  protected readonly stateLabel = (t: AgentTokenView) => (panelExtras.tokens as unknown as Record<string, string>)[tokenState(t)]
}
