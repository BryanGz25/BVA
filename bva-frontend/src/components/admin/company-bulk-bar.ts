import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { BTN_LINE, BTN_MAIN, Feedback, INPUT, SelectField } from './live-ui'
import type { CompanyBulk } from '../../hooks/useCompanyBulk'
import type { ApiTenantStatus } from '../../services/adminTenantService'
import { adminLive } from '../../content/es'

/** Barra de acciones en lote: aparece cuando hay empresas elegidas (y para mostrar el resultado). */
@Component({
  selector: 'bva-company-bulk-bar',
  imports: [Feedback, SelectField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    @let count = bulk().selected().length;
    @if (count === 0) {
      @if (bulk().state().message) {
        <div class="mb-4"><bva-feedback [state]="bulk().state()" /></div>
      }
    } @else {
      <div role="region" [attr.aria-label]="text.selected(count)" class="mb-4 grid gap-3 rounded-xl border border-blue/40 bg-blue/5 p-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <p class="m-0 text-sm font-semibold">{{ text.selected(count) }}</p>
          <div class="flex flex-wrap gap-2">
            <button type="button" (click)="mail.emit()" [class]="line">{{ text.mail }}</button>
            <button type="button" (click)="bulk().clear()" [class]="line">{{ text.clear }}</button>
          </div>
        </div>
        <form novalidate (submit)="$event.preventDefault(); bulk().apply()" class="flex flex-wrap items-end gap-3">
          <bva-select-field [label]="text.status" [value]="bulk().status()" (changed)="setStatus($event)">
            <option value="">{{ text.choose }}</option>
            @for (o of statuses; track o[0]) {
              <option [value]="o[0]">{{ o[1] }}</option>
            }
          </bva-select-field>
          <label class="flex min-w-56 flex-1 flex-col gap-1 text-xs font-semibold">
            {{ text.reason }}
            <input [value]="bulk().reason()" maxlength="300" (input)="bulk().reason.set($any($event.target).value)" [class]="input" />
          </label>
          @if (bulk().confirming()) {
            <div role="alertdialog" [attr.aria-label]="question()" class="flex flex-wrap items-center gap-2">
              <span class="text-sm">{{ question() }}</span>
              <button type="submit" [disabled]="bulk().busy()" [class]="main + ' min-h-10'">{{ text.apply }}</button>
              <button type="button" (click)="bulk().cancel()" [class]="line + ' min-h-10'">{{ cancel }}</button>
            </div>
          } @else {
            <button type="submit" [disabled]="bulk().busy() || !bulk().status()" [class]="main + ' min-h-10'">{{ text.apply }}</button>
          }
        </form>
        <bva-feedback [state]="bulk().state()" />
      </div>
    }
  `,
})
export class CompanyBulkBar {
  readonly bulk = input.required<CompanyBulk>()
  readonly mail = output<void>()
  protected readonly text = adminLive.companies.bulk
  protected readonly cancel = adminLive.companies.bulk.cancel
  protected readonly statuses = Object.entries(adminLive.tenantStatus)
  protected readonly line = BTN_LINE
  protected readonly main = BTN_MAIN
  protected readonly input = INPUT
  protected question() {
    const status = this.bulk().status()
    return status ? this.text.confirm(this.bulk().selected().length, adminLive.tenantStatus[status]) : ''
  }
  protected setStatus(value: string) {
    this.bulk().cancel()
    this.bulk().status.set(value as ApiTenantStatus | '')
  }
}
