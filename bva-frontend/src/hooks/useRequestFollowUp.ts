import { effect, signal } from '@angular/core'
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
export function useRequestFollowUp(id: () => number | string, onStatus: (id: string, status: RequestStatus) => void) {
  const loaded = useResource((signal) => fetchFollowUp(id(), signal))
  const people = useResource(fetchAssignees)
  const action = useAction(panelExtras.requests.failed)
  const followUp = signal<FollowUp | null>(null)
  const note = signal('')

  effect(() => followUp.set(loaded.data()))

  const update = async (changes: { status?: RequestStatus; assignedTo?: string | null }) => {
    await action.run(async () => {
      const next = await updateFollowUp(id(), changes)
      followUp.set(next)
      onStatus(String(id()), next.request.status)
    }, panelExtras.requests.saved)
  }

  const addNote = async () => {
    if (!note().trim()) return
    await action.run(async () => {
      const created = await addFollowUpNote(id(), note().trim())
      followUp.update((current) => (current ? { ...current, notes: [...current.notes, created] } : current))
      note.set('')
    }, panelExtras.requests.saved)
  }

  return {
    followUp: followUp.asReadonly(),
    loading: () => loaded.loading() || people.loading(),
    error: () => Boolean(loaded.error() || people.error()),
    reload: () => {
      loaded.reload()
      people.reload()
    },
    assignees: () => people.data() ?? [],
    note,
    update,
    addNote,
    state: action.state,
    busy: action.busy,
  }
}

/** Qué solicitud está abierta y los estados cambiados desde que se cargó la lista. */
export function useRequestList() {
  const open = signal<string | null>(null)
  const statuses = signal<Record<string, RequestStatus>>({})
  return {
    open: open.asReadonly(),
    toggle: (id: string) => open.update((current) => (current === id ? null : id)),
    statuses: statuses.asReadonly(),
    setStatus: (id: string, status: RequestStatus) => statuses.update((s) => ({ ...s, [id]: status })),
  }
}
