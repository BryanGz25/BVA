import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { AdminCard } from '../admin/admin-card'
import { PanelState } from './panel-state'
import { PanelTokenList } from './panel-token-list'
import { BTN_LINE, BTN_MAIN, Feedback, InputField } from '../admin/live-ui'
import { usePanelTokens } from '../../hooks/usePanelTokens'
import type { PanelAgent } from '../../services/tenantPanelService'
import { panelExtras } from '../../content/es'

/** Tokens de agente (owner o admin): crear, ver el valor una sola vez y revocar. */
@Component({
  selector: 'bva-panel-agent-tokens',
  imports: [AdminCard, PanelState, PanelTokenList, Feedback, InputField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <bva-admin-card [title]="text.title" [lead]="text.lead">
      @if (t.secret(); as secret) {
        <div role="alert" class="mb-4 grid gap-2 rounded-md border border-blue bg-[rgba(47,91,255,0.06)] p-4 text-sm">
          <p class="font-semibold">{{ text.once }}</p>
          <input readonly [attr.aria-label]="text.value" [value]="secret" (focus)="$any($event.target).select()" class="min-h-10 w-full rounded-md border border-edge bg-surface px-3 font-mono text-xs" />
          <div class="flex gap-2">
            <button type="button" (click)="t.copy()" [class]="main">{{ t.copied() ? text.copied : text.copy }}</button>
            <button type="button" (click)="t.dismiss()" [class]="line">{{ text.dismiss }}</button>
          </div>
        </div>
      }
      <bva-panel-state [loading]="t.tokens.loading() && !t.tokens.data()" [error]="t.tokens.error()" [empty]="!t.tokens.loading() && !t.tokens.error() && list().length === 0" [emptyText]="text.empty" (retry)="t.tokens.reload()" />
      <bva-panel-token-list [tokens]="list()" [busy]="t.busy()" (revoke)="t.revoke($event)" />
      @if (usable().length === 0) {
        <p class="mt-4 text-sm text-dim">{{ text.noAgents }}</p>
      } @else {
        <form novalidate (submit)="$event.preventDefault(); t.create()" class="mt-4 grid gap-3 border-t border-edge pt-4">
          <div class="grid gap-3 sm:grid-cols-[minmax(0,1fr)_10rem]">
            <bva-input-field [label]="text.name" [value]="t.form().name" (changed)="t.change('name', $event)" />
            <bva-input-field [label]="text.days" type="number" [value]="t.form().days" (changed)="t.change('days', $event)" />
          </div>
          <fieldset>
            <legend class="mb-2 text-xs font-semibold">{{ text.agents }}</legend>
            <div class="flex flex-wrap gap-3">
              @for (a of usable(); track a.code) {
                <label class="flex min-h-9 items-center gap-2 text-sm">
                  <input type="checkbox" [checked]="t.form().agents.includes(a.code)" (change)="t.toggleAgent(a.code)" class="size-4 accent-blue" />
                  {{ a.name }}
                </label>
              }
            </div>
          </fieldset>
          <button type="submit" [disabled]="t.busy()" [class]="main + ' min-h-10 justify-self-start'">{{ t.busy() ? text.creating : text.create }}</button>
        </form>
      }
      <div class="mt-3"><bva-feedback [state]="t.state()" /></div>
    </bva-admin-card>
  `,
})
export class PanelAgentTokens {
  readonly agents = input.required<readonly PanelAgent[]>()
  protected readonly text = panelExtras.tokens
  protected readonly main = BTN_MAIN
  protected readonly line = BTN_LINE
  protected readonly t = usePanelTokens()
  protected readonly usable = computed(() => this.agents().filter((a) => a.canRun))
  protected readonly list = computed(() => this.t.tokens.data() ?? [])
}
