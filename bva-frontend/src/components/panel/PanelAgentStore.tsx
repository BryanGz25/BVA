import PanelAgentStoreAccount from './PanelAgentStoreAccount'
import PanelAgentTestPayment from './PanelAgentTestPayment'
import AdminCard from '../admin/AdminCard'
import Button from '../ui/Button'
import PanelState from './PanelState'
import PanelAgentStoreCatalog from './PanelAgentStoreCatalog'
import { useAgentStore } from '../../hooks/useAgentStore'
import { agentStore as text } from '../../content/es'
import type { TenantRole } from '../../services/tenantPanelService'
import { money } from '../../utils/agentStore'
export default function PanelAgentStore({
  role,
  company,
  onChange,
}: {
  role: TenantRole
  company: string
  onChange: () => void
}) {
  const a = useAgentStore(company, onChange)
  const manage = role === 'owner' || role === 'admin'
  return (
    <div id="agent-store" className="grid gap-6">
      <AdminCard title={text.title}>
        <PanelState
          loading={a.loading}
          error={a.error}
          empty={false}
          emptyText=""
          onRetry={a.reload}
        />
        <p role="status">{a.message}</p>
        {a.data && !a.loading && !a.error && (
          <>
            {(!a.data.purchase.enabled || a.gatewayOff) && manage && (
              <Button onClick={a.ask}>{text.contact}</Button>
            )}
            {manage && <PanelAgentTestPayment a={a} />}
            <PanelAgentStoreCatalog a={a} manage={manage} />
            {a.selection && manage && (
              <div
                id="agent-checkout"
                className="mt-4 grid gap-3 rounded-md border border-edge bg-subtle p-4"
              >
                <p>
                  {a.selection.product.name}: {text.total}{' '}
                  <strong>{money(Number(a.selection.product.total) * a.selection.quantity)}</strong>
                </p>
                <label className="flex gap-2">
                  <input
                    id="agent-checkout-terms"
                    type="checkbox"
                    checked={a.accepted}
                    onChange={(e) => a.setAccepted(e.target.checked)}
                  />
                  {a.selection.product.kind === 'extra_runs' ? text.extraTerms : text.terms}
                </label>
                <Button
                  disabled={!a.accepted || a.busy || !a.data.purchase.enabled || a.gatewayOff}
                  onClick={() => void a.buy()}
                >
                  {text.buy}
                </Button>
              </div>
            )}
          </>
        )}
      </AdminCard>
      {a.data && !a.loading && !a.error && <PanelAgentStoreAccount a={a} manage={manage} />}
    </div>
  )
}
