import LivePlatformNotes from './LivePlatformNotes'
import LiveConsents from './LiveConsents'
import LivePlatformClients from './LivePlatformClients'
import { useState } from 'react'
import LiveAgentRuns from './LiveAgentRuns'
import AdminShell from './AdminShell'
import LiveAgentSales from './LiveAgentSales'
import LiveOverview from './LiveOverview'
import LiveCompanies from './LiveCompanies'
import LiveRequests from './LiveRequests'
import LiveCampaigns from './LiveCampaigns'
import LiveAudit from './LiveAudit'
import LiveSecurity from './LiveSecurity'
import LiveSubscriptions from './LiveSubscriptions'
import LivePayments from './LivePayments'
import LiveRevenue from './LiveRevenue'
import AdminDeletions from './AdminDeletions'
import { adminLive } from '../../content/es'

const SECTIONS: Record<string, () => React.JSX.Element> = {
  notes: LivePlatformNotes,
  consents: LiveConsents,
  clients: LivePlatformClients,
  overview: LiveOverview,
  agentRuns: LiveAgentRuns,
  agentSales: LiveAgentSales,
  tenants: LiveCompanies,
  subscriptions: LiveSubscriptions,
  payments: LivePayments,
  income: LiveRevenue,
  requests: LiveRequests,
  campaigns: LiveCampaigns,
  audit: LiveAudit,
  deletions: AdminDeletions,
  security: LiveSecurity,
}

/** Panel conectado al servidor: cada sección carga y guarda sus propios datos. */
export default function LiveAdmin() {
  const [tab, setTab] = useState('overview')
  const Section = SECTIONS[tab] ?? LiveOverview
  return (
    <AdminShell tabs={adminLive.tabs} current={tab} onTab={setTab}>
      <Section />
    </AdminShell>
  )
}
