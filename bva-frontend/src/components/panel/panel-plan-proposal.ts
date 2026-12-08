import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { AdminCard } from '../admin/admin-card'
import { modularPlan, planProposal as text, pricing } from '../../content/es'
import { PATHS } from '../../routing/paths'
import { useNavigate } from '../../hooks/useRouter'
import { planProposal, toBilling } from '../../utils/clientPlan'
import { formatColones } from '../../utils/pricing'
import type { ContactPrefill } from '../../hooks/useBlankPreview'

const moduleName = (id: string) => modularPlan.modules.find((m) => m.id === id)?.name ?? id

/**
 * Desglose de lo que paga la empresa (base + módulos − paquete, con tope) y la propuesta de BVA:
 * pasar a pago anual y los módulos que podría sumar, con su costo real.
 */
@Component({
  selector: 'bva-panel-plan-proposal',
  imports: [AdminCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]' },
  template: `
    <bva-admin-card [title]="text.title" [lead]="text.lead + ' ' + text.billing[p().billing] + '.'">
      <div [class]="line">
        <span class="text-dim">{{ text.base }}</span>
        <span class="font-semibold whitespace-nowrap">{{ colones(p().quote.base) }}</span>
      </div>
      <p class="mt-2 text-xs font-semibold tracking-wide text-dim uppercase">{{ text.modulesTitle }}</p>
      @for (l of p().lines; track l.id) {
        <div [class]="line">
          <span class="text-dim">{{ name(l.id) }}</span>
          <span class="font-semibold whitespace-nowrap">{{ colones(l.price) }}</span>
        </div>
      }
      @if (p().quote.discount > 0) {
        <div [class]="line">
          <span class="text-dim">{{ text.bundle(discountPercent()) }}</span>
          <span class="font-semibold whitespace-nowrap">− {{ colones(p().quote.discount) }}</span>
        </div>
      }
      @if (p().quote.capSavings > 0) {
        <div [class]="line">
          <span class="text-dim">{{ text.cap }}</span>
          <span class="font-semibold whitespace-nowrap">− {{ colones(p().quote.capSavings) }}</span>
        </div>
      }
      <div [class]="strongLine">
        <span>{{ text.monthly }}</span>
        <span class="font-semibold whitespace-nowrap">{{ colones(p().quote.perMonth) }} {{ perMonth }}</span>
      </div>
    </bva-admin-card>

    <bva-admin-card [title]="text.proposalTitle">
      <div class="grid gap-4">
        <div class="rounded-md border border-accent/40 bg-accent/8 p-4">
          <p class="font-semibold">{{ text.annualTitle }}</p>
          <p class="mt-1 text-sm text-dim">
            {{ p().annualSavings > 0 ? text.annualBody(colones(p().annual.perYear), colones(p().annualSavings)) : text.annualDone }}
          </p>
        </div>
        <div>
          <p class="font-semibold">{{ text.addTitle }}</p>
          @if (p().suggestions.length === 0) {
            <p class="mt-1 text-sm text-dim">{{ text.allIn }}</p>
          } @else {
            <p class="mt-1 text-sm text-dim">{{ text.addBody }}</p>
            <ul class="m-0 mt-3 grid list-none gap-2 p-0">
              @for (s of p().suggestions; track s.id) {
                <li class="flex items-center justify-between gap-3 rounded-md bg-subtle px-3 py-2 text-sm">
                  {{ name(s.id) }}
                  <span class="font-semibold whitespace-nowrap">+ {{ colones(s.extraPerMonth) }} {{ text.perMonth }}</span>
                </li>
              }
            </ul>
          }
        </div>
        <button
          type="button"
          (click)="ask()"
          class="inline-flex min-h-10 w-fit cursor-pointer items-center rounded-md bg-accent px-4 text-sm font-semibold text-accent-contrast transition-colors hover:bg-accent-strong"
        >{{ text.contact }}</button>
      </div>
    </bva-admin-card>
  `,
})
export class PanelPlanProposal {
  readonly modules = input.required<readonly string[]>()
  readonly billingCycle = input<string | null>()
  readonly company = input.required<string>()
  private readonly navigate = useNavigate()
  protected readonly text = text
  protected readonly perMonth = pricing.perMonth
  protected readonly colones = formatColones
  protected readonly name = moduleName
  protected readonly line = 'flex items-baseline justify-between gap-4 py-2 text-sm'
  protected readonly strongLine = 'flex items-baseline justify-between gap-4 border-t border-edge py-2 pt-3 font-display text-lg font-semibold'
  protected readonly p = computed(() => planProposal(this.modules(), toBilling(this.billingCycle() === 'yearly' ? 'yearly' : 'monthly')))
  protected readonly discountPercent = computed(() => Math.round(this.p().quote.discountRate * 100))
  protected ask() {
    const prefill: ContactPrefill = { prefill: { message: text.contactMessage(this.company()), business: this.company(), offering: 'modular' } }
    void this.navigate(PATHS.contact, { state: prefill })
  }
}
