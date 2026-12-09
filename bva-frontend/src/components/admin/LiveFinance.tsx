import AdminCard, { StatTiles, Table } from './AdminCard'
import LineChart from '../ui/LineChart'
import ShareBar from '../ui/ShareBar'
import PanelState from '../panel/PanelState'
import { BTN_LINE, SelectField } from './LiveUi'
import { useAdminFinance } from '../../hooks/useAdminOps'
import { useNavigate } from 'react-router-dom'
import { companyUrl } from '../../routing/paths'
import { formatMoney, monthLabel } from '../../utils/adminMetrics'
import { adminLive } from '../../content/es'

const { finance: text, billing } = adminLive

/** Finanzas: MRR y su historia, altas y bajas por mes, y cuentas por cobrar por antigüedad. */
export default function LiveFinance() {
  const f = useAdminFinance()
  const navigate = useNavigate()
  const c = f.current
  if (!c) {
    return (
      <AdminCard title={text.title} lead={text.lead}>
        <PanelState loading={f.loading} error={f.error} empty={!f.loading && !f.error} emptyText={text.noOverdue} onRetry={f.reload} />
      </AdminCard>
    )
  }
  const money = (value: string | number) => formatMoney(value, c.currency)
  const months = c.history.map((h) => h.month)
  return (
    <div className="grid gap-6">
      <AdminCard
        title={text.title}
        lead={text.lead}
        actions={f.currencies.length > 1 && (
          <SelectField label={text.currency} value={f.currency} onChange={f.setCurrency}>
            {f.currencies.map((code) => <option key={code} value={code}>{code}</option>)}
          </SelectField>
        )}
      >
        <StatTiles
          items={[
            { label: text.mrr, value: money(c.mrr), hint: text.arr(money(c.arr)) },
            { label: text.arpa, value: money(c.arpa), hint: text.arpaHint },
            { label: text.receivable, value: money(c.receivable) },
            { label: text.pending, value: money(c.pendingPayments.total), hint: text.pendingHint(c.pendingPayments.count, c.pendingPayments.oldestDays) },
          ]}
        />
        <div className="mt-6">
          <LineChart
            title={text.chart}
            labels={months}
            series={[{ id: 'mrr', name: text.mrr, values: c.history.map((h) => Number(h.mrr)) }]}
            xLabel={text.month}
            formatLabel={monthLabel}
            formatValue={money}
          />
        </div>
      </AdminCard>
      <div className="grid gap-6 xl:grid-cols-2">
        <AdminCard title={text.agingTitle} lead={text.agingLead}>
          <div className="mb-5">
            <ShareBar
              title={text.agingChart}
              items={c.aging.map((a) => ({ id: a.bucket, label: text.buckets[a.bucket], value: Number(a.amount) }))}
              formatValue={money}
              empty={text.noOverdue}
            />
          </div>
          <Table paginate={false} head={[...text.agingHead]} rows={c.aging.map((a) => [text.buckets[a.bucket], String(a.count), money(a.amount)])} />
        </AdminCard>
        <AdminCard title={text.churnTitle}>
          <div className="mb-5">
            <LineChart
              title={text.churnChart}
              labels={months}
              series={[
                { id: 'added', name: text.added, values: c.history.map((h) => h.added) },
                { id: 'cancelled', name: text.cancelled, values: c.history.map((h) => h.cancelled) },
              ]}
              xLabel={text.month}
              formatLabel={monthLabel}
            />
          </div>
          <Table
            paginate={false}
            head={[...text.churnHead]}
            rows={c.history.slice(-6).reverse().map((h) => [monthLabel(h.month), String(h.active), String(h.added), String(h.cancelled), h.churnPercent === null ? '—' : `${h.churnPercent} %`])}
          />
        </AdminCard>
      </div>
      <AdminCard title={text.overdueTitle}>
        {c.overdue.length === 0 ? (
          <p className="m-0 text-sm text-dim">{text.noOverdue}</p>
        ) : (
          <Table
            paginate={false}
            head={[...text.overdueHead]}
            rows={c.overdue.map((o) => [
              o.tenantName ?? String(o.tenantId),
              billing.plans[o.plan],
              String(o.days),
              money(o.amount),
              <button key="o" type="button" onClick={() => navigate(companyUrl(o.tenantId, 'billing'))} className={BTN_LINE}>{text.open}</button>,
            ])}
          />
        )}
      </AdminCard>
    </div>
  )
}
