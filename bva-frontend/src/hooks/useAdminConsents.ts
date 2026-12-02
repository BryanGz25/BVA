import { useResource } from './useResource'
import { fetchConsentSummary } from '../services/adminConsentsService'
export function useAdminConsents() {
  const resource = useResource(fetchConsentSummary)
  const totals = new Map<string, { accepted: number; rejected: number }>()
  for (const item of resource.data?.items ?? []) {
    const row = totals.get(item.document) ?? { accepted: 0, rejected: 0 }
    if (item.accepted) row.accepted += item.total
    else row.rejected += item.total
    totals.set(item.document, row)
  }
  return { ...resource, totals: [...totals].map(([document, counts]) => ({ document, ...counts })) }
}
