import { effect, signal } from '@angular/core'
import { HttpError } from '../services/httpClient'
import { fetchAgentResults, remindFollowUp, settleFollowUp, type AgentMetric, type PendingFollowUp } from '../services/agentWorkService'
import { IS_BROWSER } from '../utils/browser'
import { reportUnauthorized } from '../utils/sessionStore'
import { agentSections } from '../content/es'

/**
 * Resultado del mes de un agente (₡ recuperados, citas confirmadas…) y lo que le toca a una persona:
 * otro recordatorio de cobro, o anotar si el cliente confirmó o canceló su cita.
 */
export function useAgentResults(code: () => string) {
  const metrics = signal<AgentMetric[]>([])
  const pending = signal<PendingFollowUp[]>([])
  const loaded = signal(false)
  const busy = signal<string | null>(null)
  const error = signal('')
  const blockedLink = signal<string | null>(null)
  const version = signal(0)

  effect((onCleanup) => {
    version()
    const current = code()
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    fetchAgentResults(current, controller.signal)
      .then((r) => {
        metrics.set(r.metrics)
        pending.set(r.pending)
      })
      .catch((e: unknown) => reportUnauthorized(e))
      .finally(() => !controller.signal.aborted && loaded.set(true))
  })

  const fail = (e: unknown) => {
    reportUnauthorized(e)
    error.set((e instanceof HttpError && e.detail) || agentSections.results.failed)
  }

  const remind = async (id: string) => {
    busy.set(id)
    error.set('')
    blockedLink.set(null)
    // La ventana se abre en el mismo clic (si no, el navegador la bloquea) y luego recibe el enlace.
    const popup = IS_BROWSER ? window.open('', '_blank') : null
    try {
      const result = await remindFollowUp(id)
      if (result.url && popup && !popup.closed) {
        popup.opener = null
        popup.location.href = result.url
      } else {
        popup?.close()
        if (result.url) blockedLink.set(result.url)
      }
      version.update((v) => v + 1)
    } catch (e) {
      popup?.close()
      fail(e)
    } finally {
      busy.set(null)
    }
  }

  const settle = async (id: string, outcome: 'yes' | 'no') => {
    busy.set(id)
    error.set('')
    try {
      await settleFollowUp(id, outcome)
      version.update((v) => v + 1)
    } catch (e) {
      fail(e)
    } finally {
      busy.set(null)
    }
  }

  return {
    metrics: metrics.asReadonly(),
    pending: pending.asReadonly(),
    loaded: loaded.asReadonly(),
    busy: busy.asReadonly(),
    error: error.asReadonly(),
    blockedLink: blockedLink.asReadonly(),
    remind,
    settle,
    refresh: () => version.update((v) => v + 1),
  }
}

export type AgentResultsState = ReturnType<typeof useAgentResults>
