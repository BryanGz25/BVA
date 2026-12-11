import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { AdminCard } from './admin-card'
import { BTN_LINE, BTN_MAIN, Feedback, INPUT, formatDay } from './live-ui'
import type { PriceGroup, useAdminSettings } from '../../hooks/useAdminSettings'
import { withIva } from '../../config/pricing'
import { MODULE_LABELS } from '../../config/adminDemo'
import { formatColones } from '../../utils/pricing'
import { adminLive } from '../../content/es'

const text = adminLive.settings
type Field = { group: PriceGroup; key: string; label: string; value: string; fallback: number }

/** Precios del sitio sin IVA: planes de la página blanca, página modular y cada módulo. */
@Component({
  selector: 'bva-settings-pricing',
  imports: [AdminCard, Feedback],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    @if (view(); as v) {
      <bva-admin-card [title]="text.pricingTitle" [lead]="text.pricingLead">
        <form novalidate (submit)="$event.preventDefault(); s().save()" class="grid gap-6">
          @for (block of blocks(); track block.legend) {
            <fieldset class="m-0 grid gap-3 border-0 p-0">
              <legend class="mb-3 text-sm font-semibold">{{ block.legend }}</legend>
              <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                @for (f of block.fields; track f.group + f.key) {
                  <label class="flex flex-col gap-1 text-xs font-semibold">
                    {{ f.label }}
                    <input inputmode="numeric" [value]="f.value" maxlength="7" (input)="change(f, $event)" [class]="input + ' tabular-nums'" />
                    <span class="font-normal text-dim">{{ hint(f) }}</span>
                  </label>
                }
              </div>
            </fieldset>
          }
          <p class="m-0 text-xs text-dim">{{ v.custom && v.updatedAt ? text.changedBy(v.updatedBy, day(v.updatedAt)) : text.usingDefaults }}</p>
          <div class="flex flex-wrap items-center gap-3">
            <button type="submit" [disabled]="s().pricing.busy()" [class]="main">{{ text.save }}</button>
            @if (v.custom) {
              @if (s().confirmingReset()) {
                <span class="text-sm">{{ text.confirmReset }}</span>
                <button type="button" [disabled]="s().pricing.busy()" (click)="s().reset()" [class]="line">{{ text.reset }}</button>
                <button type="button" (click)="s().confirmingReset.set(false)" [class]="line">{{ cancel }}</button>
              } @else {
                <button type="button" [disabled]="s().pricing.busy()" (click)="s().reset()" [class]="line">{{ text.reset }}</button>
              }
            }
            <bva-feedback [state]="s().pricing.state()" />
          </div>
        </form>
      </bva-admin-card>
    }
  `,
})
export class SettingsPricing {
  readonly s = input.required<ReturnType<typeof useAdminSettings>>()
  protected readonly text = text
  protected readonly cancel = adminLive.companies.bulk.cancel
  protected readonly input = INPUT
  protected readonly main = BTN_MAIN
  protected readonly line = BTN_LINE
  protected readonly day = formatDay
  protected readonly view = computed(() => this.s().current()?.pricing)
  protected readonly blocks = computed(() => {
    const view = this.view()
    const draft = this.s().draft()
    if (!view || !draft) return []
    const labels = MODULE_LABELS as Record<string, string>
    return [
      {
        legend: text.blank,
        fields: Object.entries(draft.blankPlans).map(([key, value]): Field => ({ group: 'blankPlans', key, label: text.blankPlans[key] ?? key, value, fallback: view.defaults.blankPlans[key] ?? 0 })),
      },
      {
        legend: text.modular,
        fields: [
          { group: 'modularBase', key: '', label: text.modularBase, value: draft.modularBase, fallback: view.defaults.modularBase },
          { group: 'monthlyCap', key: '', label: text.monthlyCap, value: draft.monthlyCap, fallback: view.defaults.monthlyCap },
        ] as Field[],
      },
      {
        legend: text.modules,
        fields: Object.entries(draft.modules).map(([key, value]): Field => ({ group: 'modules', key, label: labels[key] ?? key, value, fallback: view.defaults.modules[key] ?? 0 })),
      },
    ]
  })
  protected hint(f: Field) {
    const net = /^\d+$/.test(f.value) ? Number(f.value) : null
    return `${net !== null ? text.withIva(formatColones(withIva(net))) : '—'} · ${text.byDefault(formatColones(f.fallback))}`
  }
  protected change(f: Field, event: Event) {
    const target = event.target as HTMLInputElement
    const digits = target.value.replace(/[^\d]/g, '')
    target.value = digits
    this.s().setPrice(f.group, f.key, digits)
  }
}
