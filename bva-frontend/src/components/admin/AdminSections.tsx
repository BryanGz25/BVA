import { useState } from 'react'
import AdminOverview, { AdminIncome } from './AdminOverview'
import { AdminAudit, AdminCampaigns, AdminRequests } from './AdminLists'
import AdminAgents from './AdminAgents'
import AdminDeletions from './AdminDeletions'
import AdminSecurity from './AdminSecurity'
import AdminCompanies from './AdminCompanies'
import AdminCompanyDetail from './AdminCompanyDetail'
import AdminNewCompany from './AdminNewCompany'
import AdminSubscriptions from './AdminSubscriptions'
import AdminPayments from './AdminPayments'
import type { AdminPanelApi } from '../../hooks/useAdminPanel'

/** Contenido de la pestaña activa del panel. Empresas, suscripciones y pagos abren el detalle. */
export default function AdminSections({ api }: { api: AdminPanelApi }) {
  const [adding, setAdding] = useState(false)
  const open = (id: number) => {
    api.setTab('tenants')
    api.select(id)
  }

  if (api.selected) return <AdminCompanyDetail tenant={api.selected} api={api} />

  switch (api.tab) {
    case 'tenants':
      return adding ? (
        <AdminNewCompany api={api} onClose={() => setAdding(false)} />
      ) : (
        <AdminCompanies
          tenants={api.tenants}
          today={api.today}
          onOpen={api.select}
          onAdd={() => setAdding(true)}
        />
      )
    case 'subscriptions':
      return <AdminSubscriptions tenants={api.tenants} today={api.today} onOpen={open} />
    case 'payments':
      return (
        <AdminPayments
          payments={api.payments}
          tenants={api.tenants}
          today={api.today}
          onMarkPaid={api.markPaid}
        />
      )
    case 'income':
      return <AdminIncome />
    case 'audit':
      return <AdminAudit />
    case 'campaigns':
      return <AdminCampaigns />
    case 'requests':
      return <AdminRequests />
    case 'agents':
      return <AdminAgents />
    case 'deletions':
      return <AdminDeletions />
    case 'security':
      return <AdminSecurity blocks={api.blocks} onRelease={api.release} />
    default:
      return <AdminOverview stats={api.stats} />
  }
}
