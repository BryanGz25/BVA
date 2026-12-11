import { ChangeDetectionStrategy, Component, effect, input, output, signal, untracked } from '@angular/core'
import { BTN_MAIN, InputField } from './live-ui'
import type { ApiTenant, TenantLegal } from '../../services/adminTenantService'
import { adminLive } from '../../content/es'

const { legal: text, save, saving } = adminLive.detail
const FIELDS = ['legalName', 'legalId', 'phone', 'billingEmail', 'address'] as const satisfies readonly (keyof TenantLegal)[]
type Values = Record<keyof TenantLegal, string>

const initial = (tenant: ApiTenant) => Object.fromEntries(FIELDS.map((key) => [key, tenant[key] ?? ''])) as Values

/** Razón social, cédula, teléfono, correo de facturación y dirección. Vacío se guarda como "sin dato". */
@Component({
  selector: 'bva-live-company-legal',
  imports: [InputField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <form novalidate (submit)="$event.preventDefault(); submit()" class="grid items-end gap-3 sm:grid-cols-2">
      @for (key of fields; track key) {
        <bva-input-field [label]="text[key]" [type]="type(key)" [value]="values()[key]" (changed)="set(key, $event)" />
      }
      <button type="submit" [disabled]="busy()" [class]="main + ' min-h-10 sm:w-fit'">{{ busy() ? saving : save }}</button>
    </form>
  `,
})
export class LiveCompanyLegal {
  readonly tenant = input.required<ApiTenant>()
  readonly busy = input(false)
  readonly saved = output<TenantLegal>()
  protected readonly text = text
  protected readonly fields = FIELDS
  protected readonly save = save
  protected readonly saving = saving
  protected readonly main = BTN_MAIN
  protected readonly values = signal<Values>(initial({} as ApiTenant))
  constructor() {
    // Al llegar (o volver a leer) la empresa se muestran sus datos guardados.
    effect(() => {
      const tenant = this.tenant()
      untracked(() => this.values.set(initial(tenant)))
    })
  }
  protected type(key: keyof TenantLegal) {
    return key === 'billingEmail' ? 'email' : key === 'phone' ? 'tel' : 'text'
  }
  protected set(key: keyof TenantLegal, value: string) {
    this.values.update((current) => ({ ...current, [key]: value }))
  }
  protected submit() {
    const v = this.values()
    this.saved.emit(Object.fromEntries(FIELDS.map((key) => [key, v[key].trim() || null])) as TenantLegal)
  }
}
