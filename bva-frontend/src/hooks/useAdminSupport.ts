import { useCallback, useState } from 'react'
import { useAction, useResource } from './useResource'
import { fetchSupportRuns, fetchSupportUsers, sendSupportLink, setSupportStatus, type RunFilters, type SupportUser } from '../services/adminSupportService'
import type { Id } from '../services/adminTenantService'
import { adminSupport } from '../content/es'

export function useAdminRuns() {
  const [filters, setFilters] = useState<RunFilters>({ tenantId: '', agent: '', result: '', before: '' })
  const [history, setHistory] = useState<string[]>([])
  const fetcher = useCallback((signal: AbortSignal) => fetchSupportRuns(filters, signal), [filters])
  const list = useResource(fetcher)
  const filter = (key: 'tenantId' | 'agent' | 'result', value: string) => {
    setFilters((previous) => ({ ...previous, [key]: value, before: '' }))
    setHistory([])
  }
  const next = () => {
    const last = list.data?.runs.at(-1)
    if (!last || list.loading) return
    setHistory((previous) => [...previous, filters.before])
    setFilters((previous) => ({ ...previous, before: last.id }))
  }
  const prev = () => {
    setFilters((previous) => ({ ...previous, before: history.at(-1) ?? '' }))
    setHistory((previous) => previous.slice(0, -1))
  }
  return { ...list, filters, filter, next, prev, hasPrev: history.length > 0 }
}

type Pending = { user: SupportUser; action: 'link' | 'active' | 'disabled' }
export function useSupportUsers(tenantId: Id) {
  const fetcher = useCallback((signal: AbortSignal) => fetchSupportUsers(tenantId, signal), [tenantId])
  const list = useResource(fetcher)
  const action = useAction(adminSupport.error)
  const [pending, setPending] = useState<Pending | null>(null)
  const confirm = async () => {
    if (!pending || action.busy) return
    const ok = await action.run(() => pending.action === 'link'
      ? sendSupportLink(tenantId, pending.user.id)
      : setSupportStatus(tenantId, pending.user.id, pending.action), pending.action === 'link' ? adminSupport.linkSent : adminSupport.saved)
    if (ok) { setPending(null); list.reload() }
  }
  return { ...list, ...action, pending, setPending, confirm }
}
