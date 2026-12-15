import { computed, effect, signal } from '@angular/core'
import { HttpError } from '../services/httpClient'
import { runAgent, type AgentRunView, type PanelAgent } from '../services/tenantPanelService'
import { fetchAgentRunsOf } from '../services/agentWorkService'
import { approveRun } from '../services/panelExtrasService'
import { reportUnauthorized } from '../utils/sessionStore'
import { buildBody, initialValues, missingRequired, type FormValue, type FormValues } from '../utils/agentForm'
import { panel, panelExtras } from '../content/es'

/**
 * Sección de un agente comprado: ejecutarlo con su formulario, su historial (solo de ese agente),
 * el resultado que se está viendo y la aprobación de lo que quedó en revisión. `agent` es un getter:
 * llega como entrada del componente.
 */
export function useAgentSection(agent: () => PanelAgent | null) {
  const runs = signal<AgentRunView[]>([])
  const loading = signal(true)
  const error = signal(false)
  const tick = signal(0)
  const selectedId = signal<string | null>(null)
  const values = signal<FormValues>({})
  const advanced = signal(false)
  const input = signal('')
  const lastRun = signal<AgentRunView | null>(null)
  const quotaExhausted = signal(false)
  const state = signal<{ status: 'idle' | 'sending' | 'ok' | 'error'; message: string }>({ status: 'idle', message: '' })
  /** Ventana emergente de un pedido: se abre al enviarlo y muestra el avance y luego el resultado. */
  const popup = signal(false)

  const fields = computed(() => agent()?.form ?? [])
  const code = computed(() => agent()?.code ?? null)

  // Al cambiar de agente (otra pestaña) se arma de nuevo el formulario y se pide su historial.
  effect(() => {
    const current = agent()
    if (!current) return
    values.set(initialValues(current.form ?? []))
    input.set(JSON.stringify(current.inputExample ?? {}, null, 2))
    advanced.set(!(current.form ?? []).length)
    lastRun.set(null)
    selectedId.set(null)
    popup.set(false)
    state.set({ status: 'idle', message: '' })
  })

  effect((onCleanup) => {
    tick()
    const current = code()
    if (!current) return
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    loading.set(true)
    error.set(false)
    fetchAgentRunsOf(current, controller.signal)
      .then((list) => runs.set(list))
      .catch((e: unknown) => !controller.signal.aborted && !reportUnauthorized(e) && error.set(true))
      .finally(() => !controller.signal.aborted && loading.set(false))
  })

  const reload = () => tick.update((n) => n + 1)
  /** El resultado que se ve con sus acciones: el elegido en el historial o el más reciente. */
  const selected = computed(() => runs().find((r) => r.id === selectedId()) ?? runs()[0] ?? null)

  const setValue = (name: string, value: FormValue) => values.update((current) => ({ ...current, [name]: value }))
  const toggleAdvanced = () => {
    if (!advanced()) input.set(JSON.stringify(buildBody(fields(), values()), null, 2))
    advanced.update((on) => !on)
  }

  const bodyToSend = (): { body: unknown } | { problem: string } => {
    if (!advanced()) {
      const missing = missingRequired(fields(), values())
      return missing.length ? { problem: panel.agents.missing(missing) } : { body: buildBody(fields(), values()) }
    }
    try {
      return { body: JSON.parse(input()) as unknown }
    } catch {
      return { problem: panel.agents.badJson }
    }
  }

  const run = async () => {
    const slug = agent()?.slug
    if (!slug) return
    const prepared = bodyToSend()
    if ('problem' in prepared) {
      state.set({ status: 'error', message: prepared.problem })
      return
    }
    quotaExhausted.set(false)
    state.set({ status: 'sending', message: '' })
    popup.set(true)
    try {
      const result = await runAgent(slug, prepared.body)
      lastRun.set(result)
      if (result) {
        runs.update((list) => [result, ...list.filter((r) => r.id !== result.id)])
        selectedId.set(result.id)
      }
      state.set({ status: 'ok', message: result ? panel.agents.results[result.result] : panel.agents.done })
    } catch (e) {
      reportUnauthorized(e)
      quotaExhausted.set(e instanceof HttpError && e.code === 'quota_exhausted')
      state.set({ status: 'error', message: (e instanceof HttpError && e.detail) || panel.agents.failed })
      reload()
    }
  }

  const approving = signal<string | null>(null)
  const approveError = signal('')
  const approve = async (id: string) => {
    approving.set(id)
    approveError.set('')
    try {
      const approved = await approveRun(id)
      runs.update((list) => list.map((r) => (r.id === id ? { ...r, approvedBy: approved.approvedBy, approvedAt: approved.approvedAt } : r)))
    } catch (e) {
      reportUnauthorized(e)
      approveError.set((e instanceof HttpError && e.detail) || panelExtras.agents.approveFailed)
    } finally {
      approving.set(null)
    }
  }

  return {
    runs: runs.asReadonly(),
    loading: loading.asReadonly(),
    error: error.asReadonly(),
    reload,
    selected,
    select: (id: string) => selectedId.set(id),
    // Formulario (misma forma que la pestaña de agentes: lo dibuja PanelAgentForm).
    fields,
    values: values.asReadonly(),
    setValue,
    advanced: advanced.asReadonly(),
    toggleAdvanced,
    input,
    run,
    state: state.asReadonly(),
    lastRun: lastRun.asReadonly(),
    quotaExhausted: quotaExhausted.asReadonly(),
    approve,
    approving: approving.asReadonly(),
    approveError: approveError.asReadonly(),
    popup: popup.asReadonly(),
    closePopup: () => popup.set(false),
  }
}

export type AgentSectionState = ReturnType<typeof useAgentSection>
