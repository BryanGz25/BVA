import AdminCard, { Badge, Table } from './AdminCard'
import LiveNewCampaign from './LiveNewCampaign'
import PanelState from '../panel/PanelState'
import { BTN_LINE, Feedback, Pager, formatDay } from './LiveUi'
import { useAdminCampaigns } from '../../hooks/useAdminCrm'
import { adminLive } from '../../content/es'

const { campaigns: text } = adminLive

/** Promociones reales: lista, alta como borrador, publicar y pausar. */
export default function LiveCampaigns() {
  const c = useAdminCampaigns()
  const items = c.data?.items ?? []
  return (
    <div className="grid gap-6">
      <AdminCard title={text.title} lead={text.lead}>
        <PanelState loading={c.loading && !c.data} error={c.error} empty={!c.loading && !c.error && items.length === 0} emptyText={text.empty} onRetry={c.reload} />
        <Feedback state={c.state} />
        {!c.error && items.length > 0 && (
          <Table paginate={false}
            head={[...text.head]}
            rows={items.map((p) => [
              <span key="t" className="font-semibold">{p.title}</span>,
              p.tenantId ? (p.tenantName ?? adminLive.requests.tenant(String(p.tenantId))) : text.everyone,
              p.discountPercent ? `${p.discountPercent} %` : '—',
              `${formatDay(p.startsAt)} – ${formatDay(p.endsAt)}`,
              <Badge key="s">{text.statuses[p.status]}</Badge>,
              <button key="a" type="button" disabled={c.busy} onClick={() => void c.toggle(p)} aria-label={`${p.status === 'active' ? text.pause : text.publish} ${p.title}`} className={BTN_LINE}>
                {p.status === 'active' ? text.pause : text.publish}
              </button>,
            ])}
          />
        )}
        <Pager page={c.page} pages={c.pages} onPage={c.setPage} />
      </AdminCard>
      <AdminCard title={text.addTitle}>
        <LiveNewCampaign campaigns={c} />
      </AdminCard>
    </div>
  )
}
