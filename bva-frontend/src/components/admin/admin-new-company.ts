import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { AdminCard } from './admin-card'
import { AdminChoiceGroup } from './admin-choice-group'
import { TextInput } from '../ui/text-input'
import { MODULE_KEYS, type ModuleKey } from '../../config/adminDemo'
import { admin, modularPlan, pricing } from '../../content/es'
import { useNewCompanyForm } from '../../hooks/useNewCompanyForm'
import { formatColones } from '../../utils/pricing'
import type { AdminPanelApi } from '../../hooks/useAdminPanel'

const CHIP = 'min-h-10 cursor-pointer rounded-md border px-3 text-sm font-semibold transition-colors'

/** Alta de una empresa (demostración): datos, tipo de página, plan o módulos y forma de pago. */
@Component({
  selector: 'bva-admin-new-company',
  imports: [AdminCard, AdminChoiceGroup, TextInput],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <bva-admin-card [title]="text.title" [lead]="text.lead">
      <form (submit)="f.submit($event)" novalidate class="grid gap-5">
        <div class="grid gap-4 sm:grid-cols-2">
          <bva-text-input id="nc-name" name="name" [label]="text.name" [value]="f.values().name" [error]="f.errors().name" (valueChange)="f.set('name', $event)" [required]="true" />
          <bva-text-input id="nc-email" name="email" type="email" [label]="text.email" [value]="f.values().email" [error]="f.errors().email" (valueChange)="f.set('email', $event)" [required]="true" />
        </div>
        <label class="flex flex-col gap-2 text-sm font-semibold">
          {{ text.business }}
          <select (change)="f.set('business', $any($event.target).value)" class="min-h-12 rounded-sm border border-edge bg-surface px-3 font-normal">
            @for (b of businesses; track b.id) {
              <option [value]="b.id" [selected]="f.values().business === b.id">{{ b.label }}</option>
            }
          </select>
        </label>
        <bva-admin-choice-group [legend]="text.kind" [options]="kinds" [isOn]="kindOn" (picked)="f.set('kind', $any($event))" />
        @if (f.values().kind === 'blanca') {
          <bva-admin-choice-group [legend]="text.plan" [options]="plans" [isOn]="planOn" (picked)="f.set('plan', $event)" />
        } @else {
          <bva-admin-choice-group [legend]="text.modules" [options]="modules" [isOn]="moduleOn" [error]="f.errors().modules" (picked)="f.toggleModule($any($event))" />
        }
        <bva-admin-choice-group [legend]="text.billing" [options]="billings" [isOn]="billingOn" (picked)="f.set('billing', $any($event))" />
        <div class="flex flex-wrap items-center justify-between gap-4 rounded-md bg-subtle p-4">
          <p class="text-sm text-dim">{{ text.price }}: <span class="font-display text-xl font-semibold text-fg">{{ colones(f.quote().perMonth) }}</span> {{ perMonth }}</p>
          <div class="flex gap-2">
            <button type="button" (click)="closed.emit()" [class]="chip + ' border-edge hover:border-fg'">{{ text.cancel }}</button>
            <button type="submit" [class]="chip + ' border-blue bg-blue text-white hover:bg-blue-strong'">{{ text.create }}</button>
          </div>
        </div>
      </form>
    </bva-admin-card>
  `,
})
export class AdminNewCompany {
  readonly api = input.required<AdminPanelApi>()
  readonly closed = output<void>()
  protected readonly text = admin.newCompany
  protected readonly businesses = modularPlan.businesses
  protected readonly perMonth = pricing.perMonth
  protected readonly chip = CHIP
  protected readonly colones = formatColones
  protected readonly kinds = (['blanca', 'modular'] as const).map((id) => ({ id, label: admin.companies.kinds[id] }))
  protected readonly billings = (['mensual', 'anual'] as const).map((id) => ({ id, label: pricing.billing[id] }))
  protected readonly plans = pricing.blankPlans.map((p) => ({ id: p.id, label: p.name }))
  protected readonly modules = MODULE_KEYS.map((id) => ({ id, label: modularPlan.modules.find((m) => m.id === id)?.name ?? id }))
  protected readonly f = useNewCompanyForm(
    () => this.api().tenants(),
    (input) => {
      this.api().addCompany(input)
      this.closed.emit()
    },
  )
  protected readonly kindOn = (id: string) => this.f.values().kind === id
  protected readonly planOn = (id: string) => this.f.values().plan === id
  protected readonly moduleOn = (id: string) => this.f.values().modules.includes(id as ModuleKey)
  protected readonly billingOn = (id: string) => this.f.values().billing === id
}
