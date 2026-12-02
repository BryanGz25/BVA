import AdminCard from './AdminCard'
import Button from '../ui/Button'
import type { AgentSalesState } from '../../hooks/useAdminAgentSales'
import { adminAgentSales as text } from '../../content/es'
export default function LiveAgentSalesProducts({ a }: { a: AgentSalesState }) {
  return (
    <AdminCard title={text.prices}>
      <div role="table" className="grid gap-3">
        {a.data!.products.map((p) => (
          <form
            role="row"
            key={`${p.id}-${p.price}-${p.includedRuns}-${p.isActive}`}
            onSubmit={(e) => {
              e.preventDefault()
              void a.product(p.id, e.currentTarget)
            }}
            className="flex flex-wrap items-end gap-3 border-b border-edge py-3"
          >
            <strong role="cell">{p.name}</strong>
            <label role="cell">
              {text.price}
              <input
                name="price"
                type="number"
                min={0}
                max={10000000}
                step="0.01"
                required
                defaultValue={p.price}
                className="block w-36 rounded border border-edge bg-surface p-2"
              />
            </label>
            <label role="cell">
              {text.runs}
              <input
                name="runs"
                type="number"
                min={0}
                max={1000000}
                step={1}
                required
                defaultValue={p.includedRuns}
                className="block w-32 rounded border border-edge bg-surface p-2"
              />
            </label>
            <label role="cell">
              <input name="active" type="checkbox" defaultChecked={p.isActive} /> {text.active}
            </label>
            <Button type="submit" disabled={a.busy}>
              {text.save}
            </Button>
          </form>
        ))}
      </div>
    </AdminCard>
  )
}
