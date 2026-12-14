import { effect, signal } from '@angular/core'
import { HttpError } from '../services/httpClient'
import { fetchRunActions, performRunAction, type ActionOutcome, type AgentActionKind, type RunActionView } from '../services/agentWorkService'
import type { AgentRunView } from '../services/tenantPanelService'
import { IS_BROWSER } from '../utils/browser'
import { usable } from '../utils/agentActions'
import { reportUnauthorized } from '../utils/sessionStore'
import { agentSections } from '../content/es'

/**
 * Acciones reales con un resultado: lo ya hecho (para marcarlo) y hacer una nueva. Un WhatsApp a un
 * cliente sin chat abre WhatsApp con el texto listo; si el navegador bloquea la ventana, queda el
 * enlace a la vista. `run` es un getter: cambia al elegir otra ejecución del historial.
 */
export function useAgentRunActions(run: () => AgentRunView | null, canSee: () => boolean) {
  const done = signal<RunActionView[]>([])
  const busy = signal<string | null>(null)
  const message = signal<{ tone: 'ok' | 'error'; text: string } | null>(null)
  const lastOutcome = signal<ActionOutcome | null>(null)
  /** Enlace de WhatsApp que el navegador no dejó abrir solo. */
  const blockedLink = signal<string | null>(null)

  effect((onCleanup) => {
    const current = run()
    done.set([])
    message.set(null)
    lastOutcome.set(null)
    blockedLink.set(null)
    if (!current || !canSee() || !usable(current)) return
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    fetchRunActions(current.id, controller.signal)
      .then((list) => done.set(list))
      .catch((e: unknown) => reportUnauthorized(e))
  })

  const perform = async (action: AgentActionKind, item?: string, phone?: string) => {
    const current = run()
    if (!current) return
    const key = `${action}:${item ?? 'all'}`
    busy.set(key)
    message.set(null)
    blockedLink.set(null)
    // La ventana se abre en el mismo clic (si no, el navegador la bloquea) y luego recibe el enlace.
    const popup = action === 'whatsapp' && IS_BROWSER ? window.open('', '_blank') : null
    try {
      const reply = await performRunAction(current.id, { action, ...(item !== undefined ? { item } : {}), ...(phone ? { phone } : {}) })
      done.set(reply.actions)
      lastOutcome.set(reply.result)
      if (reply.result.url) {
        if (popup && !popup.closed) {
          popup.opener = null
          popup.location.href = reply.result.url
        } else blockedLink.set(reply.result.url)
      } else popup?.close()
    } catch (e) {
      popup?.close()
      reportUnauthorized(e)
      message.set({ tone: 'error', text: (e instanceof HttpError && e.detail) || agentSections.actions.failed })
    } finally {
      busy.set(null)
    }
  }

  return {
    done: done.asReadonly(),
    busy: busy.asReadonly(),
    message: message.asReadonly(),
    lastOutcome: lastOutcome.asReadonly(),
    blockedLink: blockedLink.asReadonly(),
    perform,
  }
}

export type AgentRunActionsState = ReturnType<typeof useAgentRunActions>
