import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { MODULE_KEYS, type DemoTenant, type ModuleKey } from '../../config/adminDemo'
import { modularPlan, pricing } from '../../content/es'
import { formatColones, modulePrice } from '../../utils/pricing'

/** Casillas para habilitar los módulos de una empresa, con el precio mensual de cada uno. */
@Component({
  selector: 'bva-admin-tenants',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <fieldset>
      <legend class="sr-only">Módulos de {{ tenant().name }}</legend>
      <div class="grid gap-2 sm:grid-cols-2">
        @for (key of keys; track key) {
          @let on = tenant().modules.includes(key);
          <label [class]="'flex cursor-pointer items-center justify-between gap-3 rounded-md border px-3 py-2.5 text-sm transition-colors ' + (on ? 'border-blue bg-blue/5' : 'border-edge hover:border-dim')">
            <span class="flex items-center gap-2">
              <input type="checkbox" class="size-4 accent-blue" [checked]="on" (change)="toggled.emit({ tenantId: tenant().id, key })" />
              {{ nameOf(key) }}
            </span>
            <span class="text-xs whitespace-nowrap text-dim">{{ colones(price(key)) }} {{ perMonth }}</span>
          </label>
        }
      </div>
    </fieldset>
  `,
})
export class AdminTenants {
  readonly tenant = input.required<DemoTenant>()
  readonly toggled = output<{ tenantId: number; key: ModuleKey }>()
  protected readonly keys = MODULE_KEYS
  protected readonly perMonth = pricing.perMonth
  protected readonly colones = formatColones
  protected readonly price = modulePrice
  protected nameOf(key: ModuleKey) {
    return modularPlan.modules.find((m) => m.id === key)?.name ?? key
  }
}
