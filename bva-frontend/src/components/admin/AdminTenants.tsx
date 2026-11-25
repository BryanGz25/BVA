import { MODULE_KEYS, MODULE_LABELS, type DemoTenant, type ModuleKey } from '../../config/adminDemo'
import { admin } from '../../content/es'
import AdminCard, { Badge } from './AdminCard'

type Props = { tenants: DemoTenant[]; onToggle: (tenantId: number, key: ModuleKey) => void }

/** Empresas con casillas para habilitar los módulos de cada una. */
export default function AdminTenants({ tenants, onToggle }: Props) {
  return (
    <AdminCard title={admin.tenants.title} lead={admin.tenants.lead}>
      <ul className="grid gap-4">
        {tenants.map((t) => (
          <li key={t.id} className="rounded-md border border-line p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold">{t.name}</p>
              <p className="flex items-center gap-3 text-sm text-muted">
                {t.plan} <Badge>{t.status}</Badge>
              </p>
            </div>
            <fieldset className="mt-3">
              <legend className="sr-only">Módulos de {t.name}</legend>
              <div className="flex flex-wrap gap-x-6 gap-y-2">
                {MODULE_KEYS.map((key) => (
                  <label key={key} className="flex cursor-pointer items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      className="size-4 accent-blue"
                      checked={t.modules.includes(key)}
                      onChange={() => onToggle(t.id, key)}
                    />
                    {MODULE_LABELS[key]}
                  </label>
                ))}
              </div>
            </fieldset>
          </li>
        ))}
      </ul>
    </AdminCard>
  )
}
