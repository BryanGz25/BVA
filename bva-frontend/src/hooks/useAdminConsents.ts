import { computed } from '@angular/core'
import { useResource } from './useResource'
import { fetchConsentSummary } from '../services/adminConsentsService'

export function useAdminConsents() {
  const resource = useResource(fetchConsentSummary)
  const totals = computed(() => {
    const map = new Map<string, { accepted: number; rejected: number }>()
    for (const item of resource.data()?.items ?? []) {
      const row = map.get(item.document) ?? { accepted: 0, rejected: 0 }
      if (item.accepted) row.accepted += item.total
      else row.rejected += item.total
      map.set(item.document, row)
    }
    return [...map].map(([document, counts]) => ({ document, ...counts }))
  })
  return { ...resource, totals }
}
