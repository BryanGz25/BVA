import { DEMO_AUDIT, DEMO_INCOME, DEMO_STATS } from '../../config/adminDemo'
import { admin } from '../../content/es'
import AdminCard, { Table } from './AdminCard'

type OverviewProps = { stats?: readonly { label: string; value: string }[] }

/** Resumen: cifras clave (calculadas con las empresas y pagos actuales) y últimos movimientos. */
export default function AdminOverview({ stats = DEMO_STATS }: OverviewProps) {
  return (
    <div className="grid gap-6">
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <li key={s.label} className="rounded-lg border border-line bg-white p-5 text-ink">
            <p className="text-sm text-muted">{s.label}</p>
            <p className="mt-2 font-display text-3xl font-semibold">{s.value}</p>
          </li>
        ))}
      </ul>
      <AdminCard title={admin.overview.recent}>
        <Table
          head={['Cuándo', 'Quién', 'Acción']}
          rows={DEMO_AUDIT.slice(0, 3).map((a) => [a.when, a.who, `${a.action}: ${a.target}`])}
        />
      </AdminCard>
    </div>
  )
}

/** Ingresos de los últimos seis meses en barras. */
export function AdminIncome() {
  const max = Math.max(...DEMO_INCOME.map((i) => i.value))
  return (
    <AdminCard title={admin.income.title}>
      <div className="flex h-56 items-end gap-4" role="img" aria-label={admin.income.title}>
        {DEMO_INCOME.map((i) => (
          <div key={i.month} className="flex flex-1 flex-col items-center gap-2">
            <span className="text-xs font-semibold">{i.value}</span>
            <div
              className="w-full rounded-t-sm bg-blue"
              style={{ height: `${(i.value / max) * 100}%` }}
            />
            <span className="text-xs text-muted">{i.month}</span>
          </div>
        ))}
      </div>
    </AdminCard>
  )
}
