import { wahaRules } from '../../config/crm/waha'
import { useState, type ReactNode } from 'react'
import { appointments, bookings, properties, services, staff } from '../../config/crm/agenda'
import { customers, leads } from '../../config/crm/clients'
import { orders, products, receivables } from '../../config/crm/commerce'
import { dispatches, drivers, vehicles } from '../../config/crm/logistics'
import { socialPosts } from '../../config/crm/social'
import { crm } from '../../content/es'
import type { TenantRole } from '../../services/tenantPanelService'
import type { CrmResource } from '../../utils/crm'
import type { CrmTab } from '../../utils/crmTabs'
import CrmAvailability from './CrmAvailability'
import CrmFunnel from './CrmFunnel'
import CrmLowStock from './CrmLowStock'
import CrmPlan from './CrmPlan'
import CrmResourceView from './CrmResourceView'

type View = { id: string; label: string; resource?: CrmResource; extra?: ReactNode; custom?: ReactNode }

const view = (resource: CrmResource, extra?: ReactNode): View => ({ id: resource.key, label: crm.resources[resource.key].title, resource, extra })

const VIEWS: Record<Exclude<CrmTab, 'plan'>, View[]> = {
  clientes: [view(customers), view(leads, <CrmFunnel />)],
  agenda: [view(appointments), view(services), view(staff)],
  reservas: [view(bookings), { id: 'availability', label: crm.availability.title, custom: <CrmAvailability /> }, view(properties)],
  ventas: [view(orders), view(products, <CrmLowStock />)],
  cobros: [view(receivables)],
  logistica: [view(dispatches), view(vehicles), view(drivers)],
  redes: [view(socialPosts), view(wahaRules)],
}

function CrmSection({ views, role }: { views: View[]; role: TenantRole }) {
  const [active, setActive] = useState(views[0]?.id)
  const current = views.find((v) => v.id === active) ?? views[0]
  if (!current) return null
  return (
    <div className="grid gap-4">
      {views.length > 1 && (
        <div role="group" aria-label={crm.sections} className="flex gap-2 overflow-x-auto pb-1">
          {views.map((v) => (
            <button
              key={v.id}
              type="button"
              aria-pressed={v.id === current.id}
              onClick={() => setActive(v.id)}
              className={`min-h-10 shrink-0 cursor-pointer rounded-full border px-4 text-sm font-semibold ${v.id === current.id ? 'border-fg bg-fg text-canvas' : 'border-edge bg-surface text-dim hover:text-fg'}`}
            >
              {v.label}
            </button>
          ))}
        </div>
      )}
      {current.custom}
      {current.resource && (
        // La llave recrea la lista (y su estado, incluidas las alertas) al cambiar de apartado.
        <CrmResourceView key={current.id} resource={current.resource} role={role}>{current.extra}</CrmResourceView>
      )}
    </div>
  )
}

/** Contenido de una pestaña de los módulos operativos. */
export default function CrmPanel({ tab, role, company, modules }: { tab: CrmTab; role: TenantRole; company: string; modules: readonly string[] }) {
  if (tab === 'plan') return <CrmPlan company={company} modules={modules} />
  return <CrmSection key={tab} views={VIEWS[tab].filter((v) => v.id !== 'wahaRules' || role === 'owner' || role === 'admin')} role={role} />
}
