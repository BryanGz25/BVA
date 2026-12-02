import { useCallback, useState } from 'react'
import { useResource, useAction } from './useResource'
import {
  fetchPlatformNotes,
  createPlatformNote,
  updatePlatformNote,
  type PlatformNote,
} from '../services/platformNotesService'
import { adminLive } from '../content/es'
export function usePlatformNotes() {
  const [tenantId, setTenantId] = useState('')
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState<PlatformNote | null>(null)
  const [company, setCompany] = useState('')
  const [body, setBody] = useState('')
  const fetcher = useCallback(
    (signal: AbortSignal) => fetchPlatformNotes(tenantId, page, signal),
    [tenantId, page],
  )
  const resource = useResource(fetcher)
  const action = useAction(adminLive.saveError)
  const cancel = () => {
    setEditing(null)
    setCompany('')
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
