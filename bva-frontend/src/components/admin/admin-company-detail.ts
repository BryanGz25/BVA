import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { AdminCard, Badge, StatTiles } from './admin-card'
import { AdminTenants } from './admin-tenants'
import { AdminSitePreview } from './admin-site-preview'
import { AdminDesign } from './admin-design'
import { AdminBlocks } from './admin-blocks'
import { AdminPaymentTable } from './admin-payment-table'
import { admin, pricing } from '../../content/es'
import { formatColones } from '../../utils/pricing'
import { formatDate, planLabel, subscriptionState, tenantQuote } from '../../utils/adminBilling'
import type { AdminPanelApi } from '../../hooks/useAdminPanel'
import type { DemoTenant } from '../../config/adminDemo'

const BUTTON = 'min-h-10 cursor-pointer rounded-md border px-4 text-sm font-semibold transition-colors'

/**
 * Detalle de una empresa: cifras de su suscripción, acciones (suspender, cambiar la forma de pago,
 * plan o módulos), cómo se ve su página y sus pagos.
 */
@Component({
  selector: 'bva-admin-company-detail',
  imports: [AdminCard, Badge, StatTiles, AdminTenants, AdminSitePreview, AdminDesign, AdminBlocks, AdminPaymentTable],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="grid gap-6">
      <button type="button" (click)="api().select(null)" class="w-fit cursor-pointer text-sm font-semibold text-dim hover:text-fg">← {{ text.back }}</button>

      <bva-admin-card [title]="tenant().name" [lead]="plan() + ' · ' + tenant().email">
        <div class="mb-5 flex flex-wrap items-center gap-3">
          <bva-badge [label]="state()" />
          <button type="button" (click)="api().setStatus(tenant().id, suspended() ? 'Activa' : 'Suspendida')" [class]="button + ' ' + (suspended() ? 'border-success text-success dark:border-emerald-400 dark:text-emerald-300 hover:bg-success hover:text-white' : 'border-error text-error dark:border-red-400 dark:text-red-300 hover:bg-error hover:text-white')">{{ suspended() ? text.reactivate : text.suspend }}</button>
          <button type="button" (click)="api().toggleBilling(tenant().id)" [class]="button + ' border-fg hover:bg-fg hover:text-surface'">{{ tenant().billing === 'anual' ? text.toMonthly : text.toAnnual }}</button>
        </div>
        <bva-stat-tiles [items]="tiles()" />
      </bva-admin-card>

      @if (tenant().kind === 'modular') {
        <bva-admin-card [title]="text.modules" [lead]="text.modulesLead">
          <bva-admin-tenants [tenant]="tenant()" (toggled)="api().toggleModule($event.tenantId, $event.key)" />
        </bva-admin-card>
      } @else {
        <bva-admin-card [title]="text.plan">
          <div role="radiogroup" [attr.aria-label]="text.plan" class="flex flex-wrap gap-2">
            @for (p of plans; track p.id) {
              <button type="button" role="radio" [attr.aria-checked]="tenant().plan === p.id" (click)="api().setPlan(tenant().id, p.id)" [class]="button + ' ' + (tenant().plan === p.id ? 'border-blue bg-blue text-white' : 'border-edge hover:border-fg')">{{ p.name }}</button>
            }
          </div>
        </bva-admin-card>
      }

      <bva-admin-card [title]="design.title" [lead]="design.lead">
        <bva-admin-design [tenant]="tenant()" (changed)="api().setDesign(tenant().id, $event)" />
      </bva-admin-card>

      @if (tenant().kind === 'blanca') {
        <bva-admin-card [title]="design.blocksTitle" [lead]="design.blocksLead">
          <bva-admin-blocks [tenant]="tenant()" (changed)="api().setDesign(tenant().id, $event)" />
        </bva-admin-card>
      }

      <bva-admin-card [title]="text.preview">
        <bva-admin-site-preview [tenant]="tenant()" />
      </bva-admin-card>

      <bva-admin-card [title]="text.payments">
        @if (payments().length) {
          <bva-admin-payment-table [payments]="payments()" [tenants]="api().tenants()" [showCompany]="false" (markPaid)="api().markPaid($event)" />
        } @else {
          <p class="text-sm text-dim">{{ text.noPayments }}</p>
        }
      </bva-admin-card>
    </div>
  `,
})
export class AdminCompanyDetail {
  readonly tenant = input.required<DemoTenant>()
  readonly api = input.required<AdminPanelApi>()
  protected readonly text = admin.detail
  protected readonly design = admin.design
  protected readonly plans = pricing.blankPlans
  protected readonly button = BUTTON
  protected readonly suspended = computed(() => this.tenant().status === 'Suspendida')
  protected readonly plan = computed(() => planLabel(this.tenant()))
  protected readonly state = computed(() => subscriptionState(this.tenant(), this.api().today))
  protected readonly payments = computed(() => this.api().payments().filter((p) => p.tenantId === this.tenant().id))
  protected readonly tiles = computed(() => {
    const t = this.tenant()
    const quote = tenantQuote(t)
    return [
      { label: this.text.monthly, value: `${formatColones(quote.perMonth)} ${pricing.perMonth}` },
      { label: this.text.billing, value: quote.yearlyCharge ? pricing.billedYearly(formatColones(quote.yearlyCharge)) : pricing.billedMonthly },
      { label: this.text.since, value: formatDate(t.since) },
      { label: this.text.nextCharge, value: formatDate(t.nextCharge) },
    ]
  })
}
