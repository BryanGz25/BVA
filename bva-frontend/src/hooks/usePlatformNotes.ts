import { useCallback, useState } from 'react'
import { useResource, useAction } from './useResource'
import {
  fetchPlatformNotes,
  createPlatformNote,
  updatePlatformNote,
  type PlatformNote,
} from '../services/platformNotesService'
import { fetchTenantOptions } from '../services/adminBillingService'
import { adminLive } from '../content/es'
/** Notas de seguimiento. Con `fixedTenant` (ficha de empresa) se ven y crean solo las suyas. */
export function usePlatformNotes(fixedTenant = '') {
  const [tenantId, setTenantId] = useState(fixedTenant)
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState<PlatformNote | null>(null)
  const [company, setCompany] = useState(fixedTenant)
  const options = useResource(fetchTenantOptions)
  const [body, setBody] = useState('')
  const fetcher = useCallback(
    (signal: AbortSignal) => fetchPlatformNotes(tenantId, page, signal),
    [tenantId, page],
  )
  const resource = useResource(fetcher)
  const action = useAction(adminLive.saveError)
  const cancel = () => {
    setEditing(null)
    setCompany(fixedTenant)
    setBody('')
  }
  const save = async () => {
    if (action.busy || !body.trim() || (!editing && !company.trim())) return
    const ok = await action.run(
      () =>
        editing
          ? updatePlatformNote(editing.id, body.trim())
          : createPlatformNote(company.trim(), body.trim()),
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
    tenants: options.data?.items ?? [],
    tenantId,
    page,
    setPage,
    company,
    setCompany,
    body,
    setBody,
    editing,
    save,
    cancel,
    filter: (value: string) => {
      setTenantId(value)
      setPage(1)
    },
    edit: (note: PlatformNote) => {
      setEditing(note)
      setBody(note.body)
      setCompany(String(note.tenantId))
    },
  }
}
