import { effect, signal } from '@angular/core'
import { fetchAgentActivity, type AgentActivityView } from '../services/agentWorkService'
import { reportUnauthorized } from '../utils/sessionStore'

/** Lo que hicieron hoy los agentes por su cuenta (tarjeta de Inicio). Solo se pide si hay agentes. */
export function useAgentActivity(enabled: () => boolean) {
  const activity = signal<AgentActivityView[]>([])
  effect((onCleanup) => {
    if (!enabled()) return
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    fetchAgentActivity(controller.signal)
      .then((list) => activity.set(list))
      .catch((e: unknown) => reportUnauthorized(e))
  })
  return { activity: activity.asReadonly() }
}
