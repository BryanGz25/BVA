import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core'
import { AdminCard } from '../admin/admin-card'
import { FIELD_INPUT_CLASS } from '../ui/formClasses'
import type { BusinessHoursState } from '../../hooks/useBusinessHours'
import { crm } from '../../content/es'
import { SMALL_BUTTON } from './crmClasses'

/** Días cerrados (feriados, vacaciones): se agregan por rango de fechas y se pueden quitar. */
@Component({
  selector: 'bva-crm-closures',
  imports: [AdminCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <bva-admin-card [title]="text.closures" [lead]="text.closuresLead">
      <div class="grid gap-3 p-0.5">
        @if (canEdit()) {
          <form (submit)="$event.preventDefault(); add()" class="grid gap-2 sm:grid-cols-[repeat(4,minmax(0,1fr))_auto] sm:items-end">
            <label class="grid gap-1 text-sm font-semibold">{{ text.closureFrom }}<input type="date" required [value]="from()" (input)="from.set($any($event.target).value)" [class]="input" /></label>
            <label class="grid gap-1 text-sm font-semibold">{{ text.closureTo }}<input type="date" required [value]="to()" (input)="to.set($any($event.target).value)" [class]="input" /></label>
            <label class="grid gap-1 text-sm font-semibold">{{ text.closureStaff }}
              <select [value]="staff() ?? ''" (change)="staff.set($any($event.target).value || null)" [class]="input">
                <option value="">{{ text.company }}</option>
                @for (p of h().people(); track p.id) {
                  <option [value]="p.id">{{ p.fullName }}</option>
                }
              </select>
            </label>
            <label class="grid gap-1 text-sm font-semibold">{{ text.closureReason }}<input type="text" maxlength="120" [value]="reason()" (input)="reason.set($any($event.target).value)" [class]="input" /></label>
            <button type="submit" [class]="small">{{ text.addClosure }}</button>
          </form>
        }
        @if (h().closureError()) {
          <p role="alert" class="text-sm text-error">{{ h().closureError() }}</p>
        }
        <ul class="m-0 grid list-none gap-2 p-0">
          @for (c of h().closures(); track c.id) {
            <li class="flex flex-wrap items-center gap-2 rounded-md border border-edge px-3 py-2 text-sm">
              <span class="font-semibold">{{ c.fromDate === c.toDate ? c.fromDate : c.fromDate + ' → ' + c.toDate }}</span>
              <span class="text-dim">{{ h().nameOf(c.staffId) }}</span>
              @if (c.reason) {
                <span>{{ c.reason }}</span>
              }
              @if (canEdit()) {
                <button type="button" (click)="h().removeClosure(c.id)" [class]="small + ' ml-auto'">{{ text.remove }}</button>
              }
            </li>
          } @empty {
            <li class="text-sm text-dim">{{ text.noClosures }}</li>
          }
        </ul>
      </div>
    </bva-admin-card>
  `,
})
export class CrmClosures {
  readonly h = input.required<BusinessHoursState>()
  readonly canEdit = input.required<boolean>()
  protected readonly text = crm.hours
  protected readonly input = FIELD_INPUT_CLASS
  protected readonly small = SMALL_BUTTON
  protected readonly from = signal('')
  protected readonly to = signal('')
  protected readonly staff = signal<string | null>(null)
  protected readonly reason = signal('')
  protected async add() {
    await this.h().addClosure(this.from(), this.to(), this.reason(), this.staff())
    if (!this.h().closureError()) {
      this.from.set('')
      this.to.set('')
      this.reason.set('')
    }
  }
}
