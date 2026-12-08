import { computed, linkedSignal, signal } from '@angular/core'
import { useAction, useResource } from './useResource'
import { fetchPlatformNotes, createPlatformNote, updatePlatformNote, type PlatformNote } from '../services/platformNotesService'
import { fetchTenantOptions } from '../services/adminBillingService'
import { adminLive } from '../content/es'

/** Notas de seguimiento. Con `fixedTenant` (ficha de empresa) se ven y crean solo las suyas. */
export function usePlatformNotes(fixedTenant: () => string | undefined) {
  const tenantId = linkedSignal(() => fixedTenant() ?? '')
  const page = signal(1)
  const editing = signal<PlatformNote | null>(null)
  const company = linkedSignal(() => fixedTenant() ?? '')
  const options = useResource(fetchTenantOptions)
  const body = signal('')
  const resource = useResource((abort) => fetchPlatformNotes(tenantId(), page(), abort))
  const action = useAction(adminLive.saveError)
  const cancel = () => {
    editing.set(null)
    company.set(fixedTenant() ?? '')
    body.set('')
  }
  const save = async () => {
    const current = editing()
    if (action.busy() || !body().trim() || (!current && !company().trim())) return
    const ok = await action.run(
      () => (current ? updatePlatformNote(current.id, body().trim()) : createPlatformNote(company().trim(), body().trim())),
      adminLive.saved,
    )
    if (ok) {
      cancel()
      resource.reload()
    }
  }
  return {
    ...resource,
    action,
    tenants: computed(() => options.data()?.items ?? []),
    tenantId,
    page,
    setPage: (p: number) => page.set(p),
    company,
    setCompany: (v: string) => company.set(v),
    body,
    setBody: (v: string) => body.set(v),
    editing,
    save,
    cancel,
    filter: (value: string) => {
      tenantId.set(value)
      page.set(1)
    },
    edit: (note: PlatformNote) => {
      editing.set(note)
      body.set(note.body)
      company.set(String(note.tenantId))
    },
  }
}
