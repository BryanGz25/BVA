import { useResource, useAction } from './useResource'
import {
  fetchAgentSales,
  salesAction,
  updateAgentProduct,
} from '../services/adminAgentSalesService'
import { agentStore as text } from '../content/es'
export function useAdminAgentSales() {
  const resource = useResource(fetchAgentSales)
  const action = useAction(text.failed)
  const act = async (work: () => Promise<unknown>) => {
    if (action.busy) return
    if (await action.run(work, text.saved)) resource.reload()
  }
  const product = (id: string | number, form: HTMLFormElement) => {
    const f = new FormData(form)
    return act(() =>
      updateAgentProduct(id, {
        price: String(f.get('price')),
        includedRuns: Number(f.get('runs')),
        isActive: f.has('active'),
      }),
    )
  }
  const courtesy = (form: HTMLFormElement) => {
    const f = new FormData(form)
    return act(() =>
      salesAction('courtesy', {
        tenantId: f.get('tenant'),
        agentCode: f.get('agent'),
        months: Number(f.get('months')),
        ...(f.get('runs') ? { runs: Number(f.get('runs')) } : {}),
      }),
    )
  }
  return {
    ...resource,
    busy: action.busy,
    message: action.state.message,
    product,
    courtesy,
    action: (path: string, body?: unknown) => act(() => salesAction(path, body)),
  }
}
export type AgentSalesState = ReturnType<typeof useAdminAgentSales>
