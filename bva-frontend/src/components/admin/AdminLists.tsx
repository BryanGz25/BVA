import { DEMO_AUDIT, DEMO_CAMPAIGNS, DEMO_REQUESTS } from '../../config/adminDemo'
import { admin } from '../../content/es'
import AdminCard, { Badge, Table } from './AdminCard'

export function AdminAudit() {
  return (
    <AdminCard title={admin.audit.title} lead={admin.audit.lead}>
      <Table
        head={['Cuándo', 'Quién', 'Acción', 'Objetivo', 'IP']}
        rows={DEMO_AUDIT.map((a) => [a.when, a.who, a.action, a.target, a.ip])}
      />
    </AdminCard>
  )
}

export function AdminCampaigns() {
  return (
    <AdminCard title={admin.campaigns.title} lead={admin.campaigns.lead}>
      <Table
        head={['Campaña', 'Empresa', 'Beneficio', 'Periodo', 'Estado']}
        rows={DEMO_CAMPAIGNS.map((c) => [
          c.name,
          c.tenant,
          c.discount,
          c.period,
          <Badge key="s">{c.status}</Badge>,
        ])}
      />
    </AdminCard>
  )
}

export function AdminRequests() {
  return (
    <AdminCard title={admin.requests.title} lead={admin.requests.lead}>
      <Table
        head={['Cliente', 'Origen', 'Interés', 'Etapa']}
        rows={DEMO_REQUESTS.map((r) => [r.name, r.from, r.topic, <Badge key="s">{r.stage}</Badge>])}
      />
    </AdminCard>
  )
}

