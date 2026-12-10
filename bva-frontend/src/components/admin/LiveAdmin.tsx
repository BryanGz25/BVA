import LivePlatformNotes from './LivePlatformNotes'
import LiveConsents from './LiveConsents'
import LiveLegal from './LiveLegal'
import LivePlatformClients from './LivePlatformClients'
import type { ComponentType } from 'react'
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
import LiveTeam from './LiveTeam'
import LiveFinance from './LiveFinance'
import LiveSystem from './LiveSystem'
import LiveTickets from './LiveTickets'
import LiveSettings from './LiveSettings'
import LiveDecor from './LiveDecor'
import { adminLive } from '../../content/es'
import { useAdminRoute } from '../../hooks/useAdminRoute'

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
  team: LiveTeam,
  finance: LiveFinance,
  system: LiveSystem,
  support: LiveTickets,
  settings: LiveSettings,
  decor: LiveDecor,
}

/** Panel conectado al servidor: la sección sale de la URL y cada una carga sus propios datos. */
export default function LiveAdmin() {
  const route = useAdminRoute()
  const tab = route.section in SECTIONS ? route.section : 'overview'
  const Section = SECTIONS[tab]
  return (
    <AdminShell tabs={adminLive.tabs} current={tab} onTab={(id) => route.open(id)}>
      <Section key={`${tab}:${route.filter ?? ''}`} initial={route.filter} onOpen={route.open} />
    </AdminShell>
  )
}
