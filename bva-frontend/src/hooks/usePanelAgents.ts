import { computed, effect, signal } from '@angular/core'
import { HttpError } from '../services/httpClient'
import {
  fetchAgentRuns,
  fetchAgents,
  runAgent,
  type AgentRunView,
  type PanelAgent,
} from '../services/tenantPanelService'
import { approveRun } from '../services/panelExtrasService'
import { reportUnauthorized } from '../utils/sessionStore'
import { panel, panelExtras } from '../content/es'

/**
 * Agentes de IA de la empresa (datos reales): catálogo con licencias, bitácora de ejecuciones y
 * la prueba de un agente con su entrada de ejemplo. La entrada se valida como JSON antes de enviarla.
 */
export function usePanelAgents() {
  const agents = signal<PanelAgent[]>([])
  const quotaExhausted = signal(false)
  const configured = signal(false)
  const runs = signal<AgentRunView[]>([])
  const loading = signal(true)
  const error = signal(false)
  const tick = signal(0)
  const open = signal<string | null>(null)
  const input = signal('')
  const state = signal<{ status: 'idle' | 'sending' | 'ok' | 'error'; message: string }>({ status: 'idle', message: '' })

  effect((onCleanup) => {
    tick()
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    loading.set(true)
    error.set(false)
    Promise.all([fetchAgents(controller.signal), fetchAgentRuns(controller.signal)])
      .then(([catalog, list]) => {
        // Primero los que tiene la empresa: es lo que más le interesa ver.
        agents.set([...catalog.agents].sort((a, b) => Number(b.licensed) - Number(a.licensed)))
        configured.set(catalog.configured)
        runs.set(list)
      })
      .catch((e: unknown) => {
        if (!controller.signal.aborted && !reportUnauthorized(e)) error.set(true)
      })
      .finally(() => !controller.signal.aborted && loading.set(false))
  })

  const reload = () => tick.update((n) => n + 1)
  const openTry = (agent: PanelAgent) => {
    open.update((current) => (current === agent.slug ? null : agent.slug))
    input.set(JSON.stringify(agent.inputExample ?? {}, null, 2))
    state.set({ status: 'idle', message: '' })
  }

  const run = async () => {
    const slug = open()
    if (!slug) return
    let body: unknown
    try {
      body = JSON.parse(input())
    } catch {
      state.set({ status: 'error', message: panel.agents.badJson })
      return
    }
    quotaExhausted.set(false)
    state.set({ status: 'sending', message: '' })
    try {
      const result = await runAgent(slug, body)
      state.set({ status: 'ok', message: result ? panel.agents.results[result.result] : panel.agents.done })
      reload()
    } catch (e) {
      reportUnauthorized(e)
      quotaExhausted.set(e instanceof HttpError && e.code === 'quota_exhausted')
      state.set({ status: 'error', message: (e instanceof HttpError && e.detail) || panel.agents.failed })
      reload()
    }
  }

  const approving = signal<string | null>(null)
  const approveError = signal('')
  /** Aprueba una ejecución que quedó en «revisar» (owner o admin) y la actualiza en la bitácora. */
  const approve = async (id: string) => {
    approving.set(id)
    approveError.set('')
    try {
      const approved = await approveRun(id)
      runs.update((list) =>
        list.map((r) => (r.id === id ? { ...r, approvedBy: approved.approvedBy, approvedAt: approved.approvedAt } : r)),
      )
    } catch (e) {
      reportUnauthorized(e)
      approveError.set((e instanceof HttpError && e.detail) || panelExtras.agents.approveFailed)
    } finally {
      approving.set(null)
    }
  }

  return {
    quotaExhausted: quotaExhausted.asReadonly(),
    agents: agents.asReadonly(),
    licensed: computed(() => agents().filter((x) => x.licensed)),
    configured: configured.asReadonly(),
    runs: runs.asReadonly(),
    loading: loading.asReadonly(),
    error: error.asReadonly(),
    reload,
    open: open.asReadonly(),
    openTry,
    input,
    run,
    state: state.asReadonly(),
    approve,
    approving: approving.asReadonly(),
    approveError: approveError.asReadonly(),
  }
}

export type PanelAgentsState = ReturnType<typeof usePanelAgents>
