import { computed, effect, signal } from '@angular/core'
import { HttpError } from '../services/httpClient'
import { fetchAgentSchedules, updateAgentSchedule, type AgentScheduleView } from '../services/agentWorkService'
import { reportUnauthorized } from '../utils/sessionStore'
import { agentSections } from '../content/es'

/**
 * Trabajo automático de un agente: su horario, si está encendido, el envío por WhatsApp sin revisión
 * y su último turno. `code` es un getter (entrada del componente); `version` cambia al ejecutarlo a mano.
 */
export function useAgentSchedule(code: () => string, version: () => number) {
  const schedules = signal<AgentScheduleView[]>([])
  const loaded = signal(false)
  const saving = signal<'enabled' | 'autoSend' | null>(null)
  const error = signal('')

  effect((onCleanup) => {
    version()
    code()
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    fetchAgentSchedules(controller.signal)
      .then((list) => schedules.set(list))
      .catch((e: unknown) => reportUnauthorized(e))
      .finally(() => !controller.signal.aborted && loaded.set(true))
  })

  /** null: este agente no tiene horario (trabaja cuando se lo piden o responde por WhatsApp). */
  const schedule = computed(() => schedules().find((s) => s.code === code()) ?? null)

  const toggle = async (field: 'enabled' | 'autoSend') => {
    const current = schedule()
    if (!current) return
    saving.set(field)
    error.set('')
    try {
      const updated = await updateAgentSchedule(current.code, { [field]: !current[field] })
      schedules.update((list) => list.map((s) => (s.code === updated.code ? updated : s)))
    } catch (e) {
      reportUnauthorized(e)
      error.set((e instanceof HttpError && e.detail) || agentSections.auto.failed)
    } finally {
      saving.set(null)
    }
  }

  return { schedule, loaded: loaded.asReadonly(), saving: saving.asReadonly(), error: error.asReadonly(), toggle }
}

export type AgentScheduleState = ReturnType<typeof useAgentSchedule>
