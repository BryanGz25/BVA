import { ChangeDetectionStrategy, Component, computed } from '@angular/core'
import { AdminCard } from '../admin/admin-card'
import { PanelState } from '../panel/panel-state'
import { Field } from '../ui/field'
import { FIELD_INPUT_CLASS } from '../ui/formClasses'
import { useCrmAvailability } from '../../hooks/useCrmAvailability'
import { crm } from '../../content/es'
import { money, percent } from '../../utils/crm'
import { BADGE_TONE, PRIMARY_BUTTON } from './crmClasses'

/** Qué propiedades están libres entre dos fechas. */
@Component({
  selector: 'bva-crm-availability',
  imports: [AdminCard, PanelState, Field],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <bva-admin-card [title]="text.title" [lead]="text.lead">
      <div class="grid gap-4 p-0.5">
        @if (s.rate() !== undefined) {
          <p class="text-sm font-semibold">{{ text.occupancy(percent(s.rate()!)) }}</p>
        }
        <form (submit)="$event.preventDefault(); s.search()" class="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
          <bva-field id="availability-from" [label]="fields.checkIn">
            <input id="availability-from" type="date" [value]="s.from()" (input)="s.from.set($any($event.target).value)" [class]="inputClass" />
          </bva-field>
          <bva-field id="availability-to" [label]="fields.checkOut">
            <input id="availability-to" type="date" [value]="s.to()" (input)="s.to.set($any($event.target).value)" [class]="inputClass" />
          </bva-field>
          <button type="submit" [disabled]="!s.valid()" [class]="primary + ' min-h-12'">{{ text.search }}</button>
        </form>
        @if (s.searched()) {
          <bva-panel-state [loading]="s.result.loading()" [error]="s.result.error()" [empty]="!s.result.loading() && !s.result.error() && items().length === 0" [emptyText]="text.empty" (retry)="s.result.reload()" />
          @if (!s.result.loading() && !s.result.error()) {
            <ul class="m-0 grid list-none gap-2 p-0">
              @for (p of items(); track p.id) {
                <li class="flex flex-wrap items-center justify-between gap-2 rounded-md border border-edge p-3 text-sm">
                  <span class="min-w-0 wrap-break-word">
                    <strong>{{ p['name'] }}</strong> · {{ row.capacity(num(p['capacity'])) }} · {{ row.perNight(money(p['basePrice'])) }}
                  </span>
                  <span [class]="'rounded-full px-2.5 py-0.5 text-xs font-semibold ' + (p['available'] ? tone.ok : tone.off)">{{ p['available'] ? text.free : text.busy }}</span>
                </li>
              }
            </ul>
          }
        }
      </div>
    </bva-admin-card>
  `,
})
export class CrmAvailability {
  protected readonly text = crm.availability
  protected readonly fields = crm.fields
  protected readonly row = crm.row
  protected readonly inputClass = FIELD_INPUT_CLASS
  protected readonly primary = PRIMARY_BUTTON
  protected readonly tone = BADGE_TONE
  protected readonly money = money
  protected readonly num = (v: unknown) => Number(v)
  protected readonly percent = percent
  protected readonly s = useCrmAvailability()
  protected readonly items = computed(() => this.s.result.data()?.items ?? [])
}
