import AdminCard, { Badge, FilterChips, Table } from './AdminCard'
import { admin } from '../../content/es'
import { useCompanyFilter, type KindFilter } from '../../hooks/useAdminFilters'
import type { DemoTenant } from '../../config/adminDemo'
import { formatColones } from '../../utils/pricing'
import { formatDate, planLabel, subscriptionState, tenantQuote } from '../../utils/adminBilling'

type Props = {
  tenants: readonly DemoTenant[]
  today: string
  onOpen: (id: number) => void
  onAdd: () => void
}

const { companies: text } = admin

/** Lista de empresas: búsqueda, filtro por tipo de página y lo clave de cada una en una fila. */
export default function AdminCompanies({ tenants, today, onOpen, onAdd }: Props) {
  const { query, setQuery, kind, setKind, list, counts } = useCompanyFilter(tenants)
  const kinds = (Object.keys(text.kinds) as KindFilter[]).map((id) => ({
    id,
    label: text.kinds[id],
    count: counts[id],
  }))

  return (
    <AdminCard title={text.title} lead={text.lead}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <label className="sr-only" htmlFor="admin-search">
            {text.search}
          </label>
          <input
            id="admin-search"
            type="search"
            placeholder={text.search}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="min-h-10 w-56 rounded-md border border-line px-3 text-sm focus-visible:border-blue"
          />
          <FilterChips options={kinds} value={kind} onChange={setKind} label={text.title} />
        </div>
        <button
          type="button"
          onClick={onAdd}
          className="min-h-10 cursor-pointer rounded-md bg-blue px-4 text-sm font-semibold text-white hover:bg-blue-strong"
        >
          + {text.add}
        </button>
      </div>
      {list.length === 0 ? (
        <p className="rounded-md bg-mist p-6 text-center text-sm text-muted">{text.empty}</p>
      ) : (
        <Table
          head={[...text.head]}
          rows={list.map((t) => [
            <div key="n" className="flex flex-col">
              <span className="font-semibold">{t.name}</span>
              <span className="text-xs text-muted">{t.email}</span>
            </div>,
            planLabel(t),
            t.billing === 'anual' ? 'Anual' : 'Mensual',
            <span key="m" className="font-semibold whitespace-nowrap">
              {formatColones(tenantQuote(t).perMonth)}
            </span>,
            <span key="d" className="whitespace-nowrap">
              {formatDate(t.nextCharge)}
            </span>,
            <Badge key="s">{subscriptionState(t, today)}</Badge>,
            <button
              key="v"
              type="button"
              onClick={() => onOpen(t.id)}
              aria-label={`${text.view} ${t.name}`}
              className="min-h-9 cursor-pointer rounded-md border border-ink px-3 text-xs font-semibold transition-colors hover:bg-ink hover:text-white"
            >
              {text.view}
            </button>,
          ])}
        />
      )}
      <p className="mt-3 text-xs text-muted">{text.count(list.length)}</p>
    </AdminCard>
  )
}
