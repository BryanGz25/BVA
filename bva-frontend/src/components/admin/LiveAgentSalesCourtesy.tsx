import AdminCard from './AdminCard'
import Button from '../ui/Button'
import type { AgentSalesState } from '../../hooks/useAdminAgentSales'
import { adminAgentSales as text } from '../../content/es'
export default function LiveAgentSalesCourtesy({ a }: { a: AgentSalesState }) {
  return (
    <AdminCard title={text.courtesy}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void a.courtesy(e.currentTarget)
        }}
        className="flex flex-wrap items-end gap-3"
      >
        <label>
          {text.tenant}
          <select
            name="tenant"
            required
            defaultValue=""
            className="block rounded border border-edge bg-surface p-2"
          >
            <option value="" disabled>
              {text.choose}
            </option>
            {a.data!.tenants.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          {text.agent}
          <select
            name="agent"
            required
            defaultValue=""
            className="block rounded border border-edge bg-surface p-2"
          >
            <option value="" disabled>
              {text.choose}
            </option>
            {a
              .data!.products.filter((p) => p.kind === 'agent')
              .map((p) => (
                <option key={p.code} value={p.code}>
                  {p.name}
                </option>
              ))}
          </select>
        </label>
        <label>
          {text.months}
          <input
            name="months"
            type="number"
            min={1}
            max={12}
            step={1}
            required
            defaultValue={1}
            className="block w-24 rounded border border-edge bg-surface p-2"
          />
        </label>
        <label>
          {text.optionalRuns}
          <input
            name="runs"
            type="number"
            min={1}
            max={100000}
            step={1}
            className="block w-32 rounded border border-edge bg-surface p-2"
          />
        </label>
        <Button type="submit" disabled={a.busy}>
          {text.grant}
        </Button>
      </form>
    </AdminCard>
  )
}
