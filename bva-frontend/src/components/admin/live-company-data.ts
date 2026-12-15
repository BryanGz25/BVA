import { ChangeDetectionStrategy, Component, input, linkedSignal, output } from '@angular/core'
import { BTN_MAIN, InputField, SelectField } from './live-ui'
import type { ApiIndustry, ApiTenant } from '../../services/adminTenantService'
import { adminLive } from '../../content/es'

/** Edición de nombre, rubro y color de una empresa. El servidor valida antes de guardar. */
@Component({
  selector: 'bva-live-company-data',
  imports: [InputField, SelectField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <form novalidate (submit)="submit($event)" class="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_12rem_10rem_auto]">
      <bva-input-field [label]="form.name" [value]="name()" (changed)="name.set($event)" />
      <bva-select-field [label]="form.industry" [value]="industry()" (changed)="industry.set($event)">
        @for (o of industries; track o[0]) {
          <option [value]="o[0]">{{ o[1] }}</option>
        }
      </bva-select-field>
      <bva-input-field [label]="form.color" [value]="color()" (changed)="color.set($event)" />
      <button type="submit" [disabled]="busy()" [class]="main + ' min-h-10'">{{ busy() ? text.saving : text.save }}</button>
    </form>
  `,
})
export class LiveCompanyData {
  readonly tenant = input.required<ApiTenant>()
  readonly busy = input(false)
  readonly saved = output<Pick<ApiTenant, 'name' | 'industry' | 'primaryColor'>>()
  protected readonly form = adminLive.form
  protected readonly text = adminLive.detail
  protected readonly industries = Object.entries(adminLive.industries)
  protected readonly main = BTN_MAIN
  protected readonly name = linkedSignal(() => this.tenant().name)
  protected readonly industry = linkedSignal<string>(() => this.tenant().industry)
  protected readonly color = linkedSignal(() => this.tenant().primaryColor)

  protected submit(event: Event) {
    event.preventDefault()
    this.saved.emit({ name: this.name().trim(), industry: this.industry() as ApiIndustry, primaryColor: this.color().trim() })
  }
}
