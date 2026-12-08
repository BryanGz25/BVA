import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core'
import { LogisticsRoute } from './logistics-route'
import { valueLabel, type CrmAction, type CrmResource, type CrmRow } from '../../utils/crm'
import { BADGE_TONE, SMALL_BUTTON } from './crmClasses'

/** Una tarjeta por registro: título, estado, datos y acciones permitidas. Sirve igual en celular. */
@Component({
  selector: 'bva-crm-row-item',
  imports: [LogisticsRoute],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-2 rounded-md border border-edge p-4' },
  template: `
    <div class="flex flex-wrap items-start justify-between gap-2">
      <p class="min-w-0 font-semibold wrap-break-word">{{ title() }}</p>
      @if (badge(); as b) {
        <span [class]="'rounded-full px-2.5 py-0.5 text-xs font-semibold ' + b.cls">{{ b.label }}</span>
      }
    </div>
    @if (details().length) {
      <p class="text-sm wrap-break-word text-dim">{{ details().join(' · ') }}</p>
    }
    @if (actions().length) {
      <div class="flex flex-wrap gap-2">
        @for (action of actions(); track action.id) {
          <button type="button" (click)="act.emit(action)" [attr.aria-label]="action.label + ': ' + title()" [class]="small">{{ action.label }}</button>
        }
      </div>
    }
    @if (resource().key === 'dispatches') {
      <bva-logistics-route [id]="row().id" [writable]="writable()" />
    }
  `,
})
export class CrmRowItem {
  readonly resource = input.required<CrmResource>()
  readonly row = input.required<CrmRow>()
  readonly actions = input.required<CrmAction[]>()
  readonly act = output<CrmAction>()
  protected readonly small = SMALL_BUTTON
  protected readonly title = computed(() => this.resource().title(this.row()))
  protected readonly details = computed(() => this.resource().details(this.row()).filter(Boolean))
  protected readonly badge = computed(() => {
    const b = this.resource().badge?.(this.row())
    return b ? { cls: BADGE_TONE[b.tone], label: valueLabel(b.value, this.resource().labels) } : null
  })
  protected readonly writable = computed(
    () => this.actions().length > 0 && !['delivered', 'cancelled'].includes(String(this.row()['status'])),
  )
}
