import { computed, signal } from '@angular/core'
import { useAction, useResource } from './useResource'
import { fetchLicenses, saveLicenses, type TenantLicenses } from '../services/adminTenantService'
import { adminAgentSales as text } from '../content/es'

/**
 * Asignación de agentes: se elige la empresa y se marcan los agentes que tendrá. La vigencia empieza
 * al guardar (se recibe la solicitud de activación con el pago) y no tiene fecha de fin: termina al
 * desmarcar el agente. Solo se envía lo que cambió, así una licencia vigente no se toca.
 */
export function useAgentAssignment(onSaved: () => void) {
  const company = signal('')
  const picks = signal<Record<string, boolean>>({})
  const action = useAction(text.assign.failed)
  const licenses = useResource<TenantLicenses | null>((abort) => (company() ? fetchLicenses(company(), abort) : Promise.resolve(null)))

  const list = computed(() => licenses.data()?.licenses ?? [])
  const isOn = (code: string, licensed: boolean) => picks()[code] ?? licensed
  const changes = computed(() => {
    const result: Record<string, boolean> = {}
    for (const agent of list()) {
      const wanted = picks()[agent.code]
      if (wanted !== undefined && wanted !== agent.licensed) result[agent.code] = wanted
    }
    return result
  })
  const pending = computed(() => Object.keys(changes()).length)

  const choose = (id: string) => {
    company.set(id)
    picks.set({})
  }
  const toggle = (code: string, on: boolean) => picks.update((p) => ({ ...p, [code]: on }))
  const save = async () => {
    if (action.busy() || !pending()) return
    if (await action.run(() => saveLicenses(company(), changes(), null), text.assign.saved)) {
      picks.set({})
      licenses.reload()
      onSaved()
    }
  }
  return { company, choose, list, isOn, toggle, pending, save, loading: licenses.loading, error: licenses.error, reload: licenses.reload, state: action.state, busy: action.busy }
}
export type AgentAssignmentState = ReturnType<typeof useAgentAssignment>
