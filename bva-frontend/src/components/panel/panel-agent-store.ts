import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core'
import { PanelAgentStoreAccount } from './panel-agent-store-account'
import { PanelAgentTestPayment } from './panel-agent-test-payment'
import { PanelAgentStoreCatalog } from './panel-agent-store-catalog'
import { AdminCard } from '../admin/admin-card'
import { Button } from '../ui/button'
import { PanelState } from './panel-state'
import { useAgentStore } from '../../hooks/useAgentStore'
import { agentStore as text } from '../../content/es'
import type { TenantRole } from '../../services/tenantPanelService'
import { money } from '../../utils/agentStore'

@Component({
  selector: 'bva-panel-agent-store',
  imports: [PanelAgentStoreAccount, PanelAgentTestPayment, PanelAgentStoreCatalog, AdminCard, Button, PanelState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { id: 'agent-store', class: 'grid gap-6' },
  template: `
    <bva-admin-card [title]="text.title">
      <bva-panel-state [loading]="a.loading()" [error]="a.error()" (retry)="a.reload()" />
      <p role="status">{{ a.confirming() ? text.confirming : a.message() }}</p>
      @if (ready(); as data) {
        @if ((!data.purchase.enabled || a.gatewayOff()) && manage()) {
          <bva-button (click)="a.ask()">{{ text.contact }}</bva-button>
        }
        @if (manage()) {
          <bva-panel-agent-test-payment [a]="a" />
        }
        <bva-panel-agent-store-catalog [a]="a" [manage]="manage()" />
        @if (a.selection(); as sel) {
          @if (manage()) {
            <div id="agent-checkout" class="mt-4 grid gap-3 rounded-md border border-edge bg-subtle p-4">
              <p>{{ sel.product.name }}: {{ text.total }} <strong>{{ money(+sel.product.total * sel.quantity) }}</strong></p>
              @if (a.methods().length > 1) {
                <fieldset class="flex flex-wrap gap-2">
                  <legend class="mb-1 text-sm font-semibold">{{ text.payWith }}</legend>
                  @for (m of a.methods(); track m.name) {
                    <label [class]="'flex min-h-10 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm has-focus-visible:outline-2 has-focus-visible:outline-offset-2 ' + (a.method() === m.name ? 'border-fg bg-fg text-canvas' : 'border-edge bg-surface')">
                      <input type="radio" name="agent-pay-with" class="sr-only" [value]="m.name" [checked]="a.method() === m.name" (change)="a.setMethod(m.name)" />
                      {{ text.providers[m.name] }}
                    </label>
                  }
                </fieldset>
              }
              @if (a.usdTotal(); as amount) {
                <p class="text-sm text-dim">{{ text.usd(amount, data.purchase.crcPerUsd) }}</p>
              }
              <label class="flex gap-2">
                <input id="agent-checkout-terms" type="checkbox" [checked]="a.accepted()" (change)="a.accepted.set($any($event.target).checked)" />
                {{ sel.product.kind === 'extra_runs' ? text.extraTerms : text.terms }}
              </label>
              <bva-button [disabled]="!a.accepted() || a.busy() || !data.purchase.enabled || a.gatewayOff()" (click)="a.buy()">{{ text.buy }}</bva-button>
            </div>
          }
        }
      }
    </bva-admin-card>
    @if (ready()) {
      <bva-panel-agent-store-account [a]="a" [manage]="manage()" />
    }
  `,
})
export class PanelAgentStore {
  readonly role = input.required<TenantRole>()
  readonly company = input.required<string>()
  readonly changed = output<void>()
  protected readonly text = text
  protected readonly money = money
  protected readonly a = useAgentStore(() => this.company(), () => this.changed.emit())
  protected readonly manage = computed(() => this.role() === 'owner' || this.role() === 'admin')
  protected readonly ready = computed(() => (this.a.data() && !this.a.loading() && !this.a.error() ? this.a.data() : null))
}
