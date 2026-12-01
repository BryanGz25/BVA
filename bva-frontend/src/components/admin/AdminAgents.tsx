import AdminCard, { Badge, Table } from './AdminCard'
import { DEMO_AGENT_LICENSES } from '../../config/adminDemo'
import { AGENT_OFFERS, EXTRA_RUNS_PRICE } from '../../config/agents'
import { licenseRows, licensesIncome } from '../../utils/agentLicenses'
import { formatColones } from '../../utils/pricing'
import { admin, agents as catalog } from '../../content/es'

const NUMBER = new Intl.NumberFormat('es-CR')
const { agents: text } = admin
const nameOf = (id: string) => catalog.items[id as keyof typeof catalog.items]?.name ?? id

/**
 * Agentes de IA en el panel: licencias de cada empresa con su uso del mes (alerta al 80 % del
 * cupo para ofrecer ejecuciones extra), ingreso mensual y el catálogo con los mismos precios
 * que ve el público en /servicios/agentes.
 */
export default function AdminAgents() {
  const rows = licenseRows(DEMO_AGENT_LICENSES)
  const near = rows.filter((r) => r.nearLimit).length
  return (
    <div className="grid gap-6">
      <AdminCard title={text.title} lead={text.lead}>
        <dl className="mb-5 grid grid-cols-3 gap-3 max-[640px]:grid-cols-1">
          {[
            [text.active, String(rows.filter((r) => r.status === 'Activo').length)],
            [text.income, formatColones(licensesIncome(rows))],
            [text.near, String(near)],
          ].map(([label, value]) => (
            <div key={label} className="rounded-md bg-mist p-4">
              <dt className="text-xs font-semibold tracking-wide text-muted uppercase">{label}</dt>
              <dd className="m-0 font-display text-2xl font-bold">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="overflow-x-auto">
          <Table
            head={[text.cols.tenant, text.cols.agent, text.cols.license, text.cols.usage, text.cols.status]}
            rows={rows.map((r) => [
              r.tenant,
              nameOf(r.agent),
              formatColones(r.monthly),
              <div key="u" className="flex min-w-40 flex-col gap-1">
                <span className="text-xs">{NUMBER.format(r.used)} / {NUMBER.format(r.runs)}</span>
                <span aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-line">
                  <span className={`block h-full rounded-full ${r.nearLimit ? 'bg-[#f59e0b]' : 'bg-blue'}`} style={{ width: `${Math.min(r.usage, 1) * 100}%` }} />
                </span>
                {r.nearLimit && <span className="text-xs font-semibold text-[#b45309]">{text.offerExtra(formatColones(EXTRA_RUNS_PRICE))}</span>}
              </div>,
              <Badge key="s">{r.status}</Badge>,
            ])}
          />
        </div>
      </AdminCard>

      <AdminCard title={text.catalogTitle} lead={text.catalogLead}>
        <div className="overflow-x-auto">
          <Table
            head={[text.cols.agent, text.cols.license, text.cols.included]}
            rows={AGENT_OFFERS.map((a) => [nameOf(a.id), formatColones(a.monthly), NUMBER.format(a.runs)])}
          />
        </div>
      </AdminCard>
    </div>
  )
}
