import LivePlatformNotes from './LivePlatformNotes'
import LiveConsents from './LiveConsents'
import LiveLegal from './LiveLegal'
import LivePlatformClients from './LivePlatformClients'
import { useState, type ComponentType } from 'react'
import LiveAgentRuns from './LiveAgentRuns'
import AdminShell from './AdminShell'
import LiveAgentSales from './LiveAgentSales'
import LiveOverview from './LiveOverview'
import LiveCompanies from './LiveCompanies'
import LiveRequests from './LiveRequests'
import LiveMail from './LiveMail'
import LiveCampaigns from './LiveCampaigns'
import LiveAudit from './LiveAudit'
import LiveSecurity from './LiveSecurity'
import LiveSubscriptions from './LiveSubscriptions'
import LivePayments from './LivePayments'
import LiveRevenue from './LiveRevenue'
import AdminDeletions from './AdminDeletions'
import LiveReceivedInvoices from './LiveReceivedInvoices'
import { adminLive } from '../../content/es'

/** `initial`: filtro con el que abre la sección cuando se llega desde «Por atender». */
type SectionProps = { tenantId?: string; initial?: string; onOpen: (tab: string, filter?: string) => void }

const SECTIONS: Record<string, ComponentType<SectionProps>> = {
  notes: LivePlatformNotes,
  consents: LiveConsents,
  legal: LiveLegal,
  clients: LivePlatformClients,
  overview: LiveOverview,
  agentRuns: LiveAgentRuns,
  agentSales: LiveAgentSales,
  tenants: LiveCompanies,
  subscriptions: LiveSubscriptions,
  payments: LivePayments,
  income: LiveRevenue,
  invoices: LiveReceivedInvoices,
  requests: LiveRequests,
  mail: LiveMail,
  campaigns: LiveCampaigns,
  audit: LiveAudit,
  deletions: AdminDeletions,
  security: LiveSecurity,
}

/** Panel conectado al servidor: cada sección carga y guarda sus propios datos. */
export default function LiveAdmin() {
  const [view, setView] = useState<{ tab: string; filter?: string }>({ tab: 'overview' })
  const Section = SECTIONS[view.tab] ?? LiveOverview
  const open = (tab: string, filter?: string) => setView({ tab, filter })
  return (
    <AdminShell tabs={adminLive.tabs} current={view.tab} onTab={open}>
      <Section initial={view.filter} onOpen={open} />
    </AdminShell>
  )
}
