import Button from '../ui/Button'
import { useExtraRuns } from '../../hooks/useExtraRuns'
import type { AgentStoreState } from '../../hooks/useAgentStore'
import { agentStore as text } from '../../content/es'
import { money } from '../../utils/agentStore'
export default function PanelAgentExtraRuns({ a, code }: { a: AgentStoreState; code: string }) {
  const q = useExtraRuns()
  const product = a.data?.products.find(
    (p) => p.kind === 'extra_runs' && p.code === 'extra100' && p.isActive,
  )
  if (!product || !a.data?.purchase.enabled || a.gatewayOff) return null
  return (
    <div className="flex flex-wrap items-center gap-3">
      <label>
        {text.blocks}
        <input
          className="ml-2 w-20 rounded border border-edge bg-surface p-2"
          type="number"
          min={1}
          max={10}
          value={q.quantity}
          onChange={(e) => q.change(e.target.value)}
        />
      </label>
      <span>{money(Number(product.total) * q.quantity)}</span>
      <Button disabled={a.busy} onClick={() => a.choose(product, code, q.quantity)}>
        {text.extra}
      </Button>
    </div>
  )
}
