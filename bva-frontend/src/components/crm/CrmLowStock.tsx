import { useCrmLoad } from '../../hooks/useCrmLoad'
import { crm } from '../../content/es'
import type { CrmRow } from '../../utils/crm'

/** Alerta de productos con poca existencia. */
export default function CrmLowStock() {
  const { data } = useCrmLoad<{ items: CrmRow[] }>('/commerce/low-stock')
  if (!data?.items.length) return null
  return (
    <div role="status" className="rounded-md bg-amber-50 p-3 text-sm text-amber-900">
      <p className="font-semibold">{crm.lowStock.title(data.items.length)}</p>
      <p className="mt-1 wrap-break-word">{data.items.slice(0, 10).map((p) => crm.lowStock.item(String(p.name), Number(p.stock))).join(' · ')}</p>
    </div>
  )
}
