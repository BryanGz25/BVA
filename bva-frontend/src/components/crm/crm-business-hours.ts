import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { AdminCard } from '../admin/admin-card'
import { PanelState } from '../panel/panel-state'
import { CrmClosures } from './crm-closures'
import { CrmAgendaRules } from './crm-agenda-rules'
import { FIELD_INPUT_CLASS } from '../ui/formClasses'
import { useBusinessHours } from '../../hooks/useBusinessHours'
import { canDo } from '../../utils/crmAccess'
import type { TenantRole } from '../../services/tenantPanelService'
import { crm } from '../../content/es'
import { PRIMARY_BUTTON } from './crmClasses'

/** Horario de atención por día (una o dos franjas), de la empresa o de un profesional, y los días cerrados. */
@Component({
  selector: 'bva-crm-business-hours',
  imports: [AdminCard, PanelState, CrmClosures, CrmAgendaRules],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <bva-admin-card [title]="text.title" [lead]="text.lead">
      <bva-panel-state [loading]="h.view.loading() && !h.view.data()" [error]="h.view.error()" (retry)="h.view.reload()" />
      @if (h.view.data(); as data) {
        <div class="grid gap-4 p-0.5">
          <p class="text-sm text-dim">{{ text.timezone(data.timezone) }} · {{ text.staffNote }}</p>
          <label class="flex flex-wrap items-center gap-2 text-sm font-semibold">
            {{ text.scope }}
            <select [value]="h.scope() ?? ''" (change)="h.scope.set($any($event.target).value || null)" [class]="input + ' w-auto'">
              <option value="">{{ text.company }}</option>
              @for (p of h.people(); track p.id) {
                <option [value]="p.id">{{ p.fullName }}</option>
              }
            </select>
          </label>
          <fieldset [disabled]="!canEdit()" class="m-0 grid gap-2 border-0 p-0">
            <legend class="sr-only">{{ text.title }}</legend>
            @for (d of h.days(); track d.weekday) {
              <div class="grid items-center gap-2 rounded-md border border-edge p-2 sm:grid-cols-[8rem_6rem_1fr]">
                <span class="font-semibold">{{ text.days[d.weekday] }}</span>
                <label class="flex items-center gap-2 text-sm">
                  <input type="checkbox" [checked]="d.open" (change)="h.setDay(d.weekday, { open: $any($event.target).checked })" />
                  {{ d.open ? text.open : text.closed }}
                </label>
                @if (d.open) {
                  <div class="flex flex-wrap items-center gap-2 text-sm">
                    <input type="time" [attr.aria-label]="text.days[d.weekday] + ' · ' + text.from" [value]="d.from1" (input)="h.setDay(d.weekday, { from1: $any($event.target).value })" [class]="input + ' w-32'" />
                    <span>–</span>
                    <input type="time" [attr.aria-label]="text.days[d.weekday] + ' · ' + text.to" [value]="d.to1" (input)="h.setDay(d.weekday, { to1: $any($event.target).value })" [class]="input + ' w-32'" />
                    <span class="text-dim">·</span>
                    <input type="time" [attr.aria-label]="text.days[d.weekday] + ' · ' + text.second + ' · ' + text.from" [value]="d.from2" (input)="h.setDay(d.weekday, { from2: $any($event.target).value })" [class]="input + ' w-32'" />
                    <span>–</span>
                    <input type="time" [attr.aria-label]="text.days[d.weekday] + ' · ' + text.second + ' · ' + text.to" [value]="d.to2" (input)="h.setDay(d.weekday, { to2: $any($event.target).value })" [class]="input + ' w-32'" />
                  </div>
                }
              </div>
            }
          </fieldset>
          @if (canEdit()) {
            <div class="flex flex-wrap items-center gap-3">
              <button type="button" (click)="h.save()" [disabled]="h.status().kind === 'saving'" [class]="primary">{{ h.status().kind === 'saving' ? text.saving : text.save }}</button>
              @if (h.status().message) {
                <p role="status" [class]="'text-sm ' + (h.status().kind === 'error' ? 'text-error' : 'text-success')">{{ h.status().message }}</p>
              }
            </div>
          } @else {
            <p class="text-sm text-dim">{{ text.readOnly }}</p>
          }
        </div>
      }
    </bva-admin-card>
    <bva-crm-closures [h]="h" [canEdit]="canEdit()" />
    <bva-crm-agenda-rules [h]="h" [canEdit]="canEdit()" />
  `,
})
export class CrmBusinessHours {
  readonly role = input.required<TenantRole>()
  protected readonly text = crm.hours
  protected readonly input = FIELD_INPUT_CLASS
  protected readonly primary = PRIMARY_BUTTON
  protected readonly h = useBusinessHours()
  protected readonly canEdit = computed(() => canDo(this.role(), 'manage'))
}
