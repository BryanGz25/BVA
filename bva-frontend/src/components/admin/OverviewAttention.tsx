import AdminCard from './AdminCard'
import type { AdminDashboard } from '../../services/adminTenantService'
import { adminLive } from '../../content/es'
import { attentionItems } from '../../utils/adminAttention'

const { overview: text } = adminLive

/** Lo que espera una acción; cada fila abre la sección que lo resuelve, ya filtrada. */
export default function OverviewAttention({
  data,
  onOpen,
}: {
  data: AdminDashboard
  onOpen: (tab: string, filter?: string) => void
}) {
  const items = attentionItems(data)
  return (
    <AdminCard title={text.attentionTitle} lead={text.attentionLead}>
      {items.length === 0 ? (
        <p className="text-sm text-dim">{text.attentionNone}</p>
      ) : (
        <ul className="m-0 grid list-none gap-2 p-0 sm:grid-cols-2">
          {items.map((item) => (
            <li key={item.key}>
              <button
                type="button"
                onClick={() => onOpen(item.tab, item.filter)}
                className="flex w-full cursor-pointer items-center gap-3 rounded-md border border-edge p-3 text-left text-sm transition-colors hover:border-blue hover:bg-subtle"
              >
                <span className="min-w-8 font-display text-2xl font-semibold">{item.count}</span>
                <span className="flex-1">{text.attention[item.key]}</span>
                <span aria-hidden="true">→</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </AdminCard>
  )
}
