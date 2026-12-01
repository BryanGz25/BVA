import { useCallback, useEffect, useState } from 'react'
import { useAction, useResource } from './useResource'
import {
  addFollowUpNote,
  fetchAssignees,
  fetchFollowUp,
  updateFollowUp,
  type FollowUp,
  type RequestStatus,
} from '../services/panelExtrasService'
import { panelExtras } from '../content/es'

/**
 * Seguimiento de una solicitud de los clientes de la empresa: estado, responsable y notas internas.
 * `onStatus` avisa a la lista para que muestre el estado nuevo sin recargarse.
 */
export function useRequestFollowUp(id: number | string, onStatus: (id: string, status: RequestStatus) => void) {
  const fetcher = useCallback((signal: AbortSignal) => fetchFollowUp(id, signal), [id])
  const loaded = useResource(fetcher)
  const people = useResource(fetchAssignees)
  const action = useAction(panelExtras.requests.failed)
  const [followUp, setFollowUp] = useState<FollowUp | null>(null)
  const [note, setNote] = useState('')

  useEffect(() => setFollowUp(loaded.data), [loaded.data])

  const update = async (changes: { status?: RequestStatus; assignedTo?: string | null }) => {
    await action.run(async () => {
      const next = await updateFollowUp(id, changes)
      setFollowUp(next)
      onStatus(String(id), next.request.status)
    }, panelExtras.requests.saved)
  }

  const addNote = async () => {
    if (!note.trim()) return
    await action.run(async () => {
      const created = await addFollowUpNote(id, note.trim())
      setFollowUp((current) => (current ? { ...current, notes: [...current.notes, created] } : current))
      setNote('')
    }, panelExtras.requests.saved)
  }

  return {
    followUp,
    loading: loaded.loading || people.loading,
    error: loaded.error || people.error,
    reload: () => {
      loaded.reload()
      people.reload()
    },
    assignees: people.data ?? [],
    note,
    setNote,
    update,
    addNote,
    state: action.state,
    busy: action.busy,
  }
}

/** Qué solicitud está abierta y los estados cambiados desde que se cargó la lista. */
export function useRequestList() {
  const [open, setOpen] = useState<string | null>(null)
  const [statuses, setStatuses] = useState<Record<string, RequestStatus>>({})
  const toggle = useCallback((id: string) => setOpen((current) => (current === id ? null : id)), [])
  const setStatus = useCallback((id: string, status: RequestStatus) => setStatuses((s) => ({ ...s, [id]: status })), [])
  return { open, toggle, statuses, setStatus }
}
