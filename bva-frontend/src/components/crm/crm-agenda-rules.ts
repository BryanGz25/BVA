import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { AdminCard } from '../admin/admin-card'
import { FIELD_INPUT_CLASS } from '../ui/formClasses'
import type { BusinessHoursState } from '../../hooks/useBusinessHours'
import { crm } from '../../content/es'
import { PRIMARY_BUTTON } from './crmClasses'

/** Reglas de las citas que agenda el bot: con o sin aprobación, plazo para mover o cancelar y topes. */
@Component({
  selector: 'bva-crm-agenda-rules',
  imports: [AdminCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (h().rules(); as r) {
      <bva-admin-card [title]="text.rules" [lead]="text.rulesLead">
        <fieldset [disabled]="!canEdit()" class="m-0 grid gap-3 border-0 p-0.5">
          <legend class="sr-only">{{ text.rules }}</legend>
          <label class="flex items-start gap-2 text-sm">
            <input type="checkbox" class="mt-1" [checked]="r.bookingApproval" (change)="h().setRule({ bookingApproval: $any($event.target).checked })" />
            {{ text.approval }}
          </label>
          <label class="grid gap-1 text-sm font-semibold">{{ text.cutoff }}
            <input type="number" min="0" max="168" step="1" [value]="r.changeCutoffHours" (input)="h().setRule({ changeCutoffHours: num($event) })" [class]="input + ' w-28'" />
          </label>
          <label class="grid gap-1 text-sm font-semibold">{{ text.hold }}
            <input type="number" min="1" max="72" step="1" [value]="r.approvalHoldHours" (input)="h().setRule({ approvalHoldHours: num($event) })" [class]="input + ' w-28'" />
          </label>
          <label class="grid gap-1 text-sm font-semibold">{{ text.maxBot }}
            <input type="number" min="1" max="10" step="1" [value]="r.maxBotAppointments" (input)="h().setRule({ maxBotAppointments: num($event) })" [class]="input + ' w-28'" />
          </label>
        </fieldset>
        @if (canEdit()) {
          <div class="mt-3 flex flex-wrap items-center gap-3">
            <button type="button" (click)="h().saveRules()" [disabled]="h().rulesStatus().kind === 'saving'" [class]="primary">
              {{ h().rulesStatus().kind === 'saving' ? text.saving : text.saveRules }}
            </button>
            @if (h().rulesStatus().message) {
              <p role="status" [class]="'text-sm ' + (h().rulesStatus().kind === 'error' ? 'text-error' : 'text-success')">{{ h().rulesStatus().message }}</p>
            }
          </div>
        }
      </bva-admin-card>
    }
  `,
})
export class CrmAgendaRules {
  readonly h = input.required<BusinessHoursState>()
  readonly canEdit = input(false)
  protected readonly text = crm.hours
  protected readonly input = FIELD_INPUT_CLASS
  protected readonly primary = PRIMARY_BUTTON
  /** El servidor valida el rango; aquí solo se pasa a número entero. */
  protected readonly num = (event: Event) => Math.trunc(Number((event.target as HTMLInputElement).value))
}
