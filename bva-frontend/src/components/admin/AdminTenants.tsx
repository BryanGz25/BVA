import { MODULE_KEYS, type DemoTenant, type ModuleKey } from '../../config/adminDemo'
import { modularPlan, pricing } from '../../content/es'
import { formatColones, modulePrice } from '../../utils/pricing'

type Props = { tenant: DemoTenant; onToggle: (tenantId: number, key: ModuleKey) => void }

const nameOf = (key: ModuleKey) => modularPlan.modules.find((m) => m.id === key)?.name ?? key

/** Casillas para habilitar los módulos de una empresa, con el precio mensual de cada uno. */
export default function AdminTenants({ tenant, onToggle }: Props) {
  return (
    <fieldset>
      <legend className="sr-only">Módulos de {tenant.name}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {MODULE_KEYS.map((key) => {
          const on = tenant.modules.includes(key)
          return (
            <label
              key={key}
              className={`flex cursor-pointer items-center justify-between gap-3 rounded-md border px-3 py-2.5 text-sm transition-colors ${on ? 'border-blue bg-blue/5' : 'border-line hover:border-muted'}`}
            >
              <span className="flex items-center gap-2">
                <input
                  type="checkbox"
                  className="size-4 accent-blue"
                  checked={on}
                  onChange={() => onToggle(tenant.id, key)}
                />
                {nameOf(key)}
              </span>
              <span className="text-xs whitespace-nowrap text-muted">
                {formatColones(modulePrice(key))} {pricing.perMonth}
              </span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
