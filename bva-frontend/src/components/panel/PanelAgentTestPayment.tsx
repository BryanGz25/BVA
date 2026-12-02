import AdminCard from '../admin/AdminCard'
import Button from '../ui/Button'
import type { AgentStoreState } from '../../hooks/useAgentStore'
import { agentStore as text } from '../../content/es'
import { money } from '../../utils/agentStore'
export default function PanelAgentTestPayment({ a }: { a: AgentStoreState }) {
  const order = a.testOrder
  if (!order) return null
  return (
    <AdminCard title={text.test}>
      <p>
        {text.order} {order.id} · {money(order.total)}
      </p>
      <div className="mt-3 flex gap-3">
        {(['paid', 'failed'] as const).map((outcome) => (
          <Button
            key={outcome}
            disabled={a.busy}
            onClick={() => void a.action(`orders/${order.id}/simulate`, { outcome })}
          >
            {outcome === 'paid' ? text.approve : text.reject}
          </Button>
        ))}
      </div>
    </AdminCard>
  )
}
