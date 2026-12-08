import { signal } from '@angular/core'
import { useAction, useResource } from './useResource'
import { fetchSupportRuns, fetchSupportUsers, sendSupportLink, setSupportStatus, type RunFilters, type SupportUser } from '../services/adminSupportService'
import type { Id } from '../services/adminTenantService'
import { adminSupport } from '../content/es'

export function useAdminRuns() {
  const filters = signal<RunFilters>({ tenantId: '', agent: '', result: '', before: '' })
  const history = signal<string[]>([])
  const list = useResource((abort) => fetchSupportRuns(filters(), abort))
  const filter = (key: 'tenantId' | 'agent' | 'result', value: string) => {
    filters.update((previous) => ({ ...previous, [key]: value, before: '' }))
    history.set([])
  }
  const next = () => {
    const last = list.data()?.runs.at(-1)
    if (!last || list.loading()) return
    history.update((previous) => [...previous, filters().before])
    filters.update((previous) => ({ ...previous, before: last.id }))
  }
  const prev = () => {
    filters.update((previous) => ({ ...previous, before: history().at(-1) ?? '' }))
    history.update((previous) => previous.slice(0, -1))
  }
  return { ...list, filters, filter, next, prev, hasPrev: () => history().length > 0 }
}

type Pending = { user: SupportUser; action: 'link' | 'active' | 'disabled' }
export function useSupportUsers(tenantId: () => Id) {
  const list = useResource((abort) => fetchSupportUsers(tenantId(), abort))
  const action = useAction(adminSupport.error)
  const pending = signal<Pending | null>(null)
  const confirm = async () => {
    const current = pending()
    if (!current || action.busy()) return
    const ok = await action.run(
      () => (current.action === 'link' ? sendSupportLink(tenantId(), current.user.id) : setSupportStatus(tenantId(), current.user.id, current.action)),
      current.action === 'link' ? adminSupport.linkSent : adminSupport.saved,
    )
    if (ok) {
      pending.set(null)
      list.reload()
    }
  }
  return { ...list, ...action, pending, setPending: (p: Pending | null) => pending.set(p), confirm }
}
