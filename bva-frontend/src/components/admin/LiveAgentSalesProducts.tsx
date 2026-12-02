import AdminCard from './AdminCard'
import Button from '../ui/Button'
import type { AgentSalesState } from '../../hooks/useAdminAgentSales'
import { adminAgentSales as text } from '../../content/es'
export default function LiveAgentSalesProducts({ a }: { a: AgentSalesState }) {
  return (
    <AdminCard title={text.prices}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-180 text-left text-fg">
          <thead className="bg-subtle text-dim">
            <tr>
              {[text.product, text.price, text.runs, text.active, text.save].map((label) => (
                <th key={label} scope="col" className="p-3">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {a.data!.products.map((p) => (
              <tr
                key={`${p.id}-${p.price}-${p.includedRuns}-${p.isActive}`}
                className="border-b border-edge"
              >
                <th scope="row" className="p-3">
                  {p.name}
                </th>
                <td className="p-3">
                  <input
                    form={`agent-product-${p.id}`}
                    aria-label={text.price}
                    name="price"
                    type="number"
                    min={0}
                    max={10000000}
                    step="0.01"
                    required
                    defaultValue={p.price}
                    className="w-36 rounded border border-edge bg-surface p-2 text-fg"
                  />
                </td>
                <td className="p-3">
                  <input
                    form={`agent-product-${p.id}`}
                    aria-label={text.runs}
                    name="runs"
                    type="number"
                    min={0}
                    max={1000000}
                    step={1}
                    required
                    defaultValue={p.includedRuns}
                    className="w-32 rounded border border-edge bg-surface p-2 text-fg"
                  />
                </td>
                <td className="p-3">
                  <input
                    form={`agent-product-${p.id}`}
                    aria-label={text.active}
                    name="active"
                    type="checkbox"
                    defaultChecked={p.isActive}
                  />
                </td>
                <td className="p-3">
                  <form
                    id={`agent-product-${p.id}`}
                    onSubmit={(e) => {
                      e.preventDefault()
                      void a.product(p.id, e.currentTarget)
                    }}
                  >
                    <Button type="submit" disabled={a.busy}>
                      {text.save}
                    </Button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminCard>
  )
}
