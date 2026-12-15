import { computed, effect, signal, untracked } from '@angular/core'
import { HttpError } from '../services/httpClient'
import { useSearchParams } from './useRouter'
import {
  fetchAgentRuns,
  fetchAgents,
  fetchCatalogStatus,
  runAgent,
  type AgentRunView,
  type PanelAgent,
} from '../services/tenantPanelService'
import { approveRun } from '../services/panelExtrasService'
import { reportUnauthorized } from '../utils/sessionStore'
import { panel, panelExtras } from '../content/es'
import { buildBody, initialValues, missingRequired, type FormValue, type FormValues } from '../utils/agentForm'

/**
 * Agentes de IA de la empresa (datos reales): catálogo con licencias, bitácora de ejecuciones y
 * la ejecución de un agente con su formulario (o, en modo avanzado, con JSON) y su último resultado.
 */
export function usePanelAgents() {
  const agents = signal<PanelAgent[]>([])
  const quotaExhausted = signal(false)
  const configured = signal(false)
  /** Sin productos ni servicios activos (null: no se sabe, p. ej. un servidor viejo). */
  const catalogEmpty = signal<boolean | null>(null)
  const runs = signal<AgentRunView[]>([])
  const loading = signal(true)
  const error = signal(false)
  const tick = signal(0)
  const open = signal<string | null>(null)
  const input = signal('')
  /** Valores del formulario del agente abierto. */
  const values = signal<FormValues>({})
  /** Modo avanzado: la entrada se escribe como JSON (para quien integra o depura). */
  const advanced = signal(false)
  /** Última ejecución de esta sesión, para mostrar su resultado debajo del formulario. */
  const lastRun = signal<AgentRunView | null>(null)
  const state = signal<{ status: 'idle' | 'sending' | 'ok' | 'error'; message: string }>({ status: 'idle', message: '' })

  effect((onCleanup) => {
    tick()
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    loading.set(true)
    error.set(false)
    // El estado del catálogo es un aviso: si falla, el resto carga igual.
    Promise.all([fetchAgents(controller.signal), fetchAgentRuns(controller.signal), fetchCatalogStatus(controller.signal).catch(() => null)])
      .then(([catalog, list, status]) => {
        catalogEmpty.set(status ? status.empty : null)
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
  const openAgent = computed(() => agents().find((agent) => agent.slug === open()) ?? null)
  const fields = computed(() => openAgent()?.form ?? [])

  const openTry = (agent: PanelAgent) => {
    open.update((current) => (current === agent.slug ? null : agent.slug))
    input.set(JSON.stringify(agent.inputExample ?? {}, null, 2))
    values.set(initialValues(agent.form ?? []))
    // Sin formulario (API anterior) se usa el JSON de ejemplo.
    advanced.set(!(agent.form ?? []).length)
    lastRun.set(null)
    state.set({ status: 'idle', message: '' })
  }

  // «Probarlo en mi panel» desde la vista previa llega con ?agente=<código>: se abre ese agente una
  // sola vez, cuando ya cargó el catálogo y si la empresa lo puede ejecutar.
  const search = useSearchParams()
  let deepLinkDone = false
  effect(() => {
    const wanted = search.params().get('agente')
    const list = agents()
    if (deepLinkDone || !wanted || loading()) return
    deepLinkDone = true
    const agent = list.find((item) => item.code === wanted)
    if (!agent?.canRun || !configured()) return
    untracked(() => openTry(agent))
    requestAnimationFrame(() => document.getElementById(`agente-${agent.code}`)?.scrollIntoView?.({ block: 'start', behavior: 'smooth' }))
  })

  const setValue = (name: string, value: FormValue) => values.update((current) => ({ ...current, [name]: value }))
  const toggleAdvanced = () => {
    // Al pasar a JSON se parte de lo que ya se llenó en el formulario.
    if (!advanced()) input.set(JSON.stringify(buildBody(fields(), values()), null, 2))
    advanced.update((on) => !on)
  }

  /** Entrada a enviar, o el mensaje de por qué todavía no se puede. */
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
    const slug = open()
    if (!slug) return
    const prepared = bodyToSend()
    if ('problem' in prepared) {
      state.set({ status: 'error', message: prepared.problem })
      return
    }
    quotaExhausted.set(false)
    lastRun.set(null)
    state.set({ status: 'sending', message: '' })
    try {
      const result = await runAgent(slug, prepared.body)
      lastRun.set(result)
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
    /** Sin catálogo y con algún agente con licencia que lo usa: el panel lo avisa. */
    catalogWarning: computed(() => catalogEmpty() === true && agents().some((x) => x.licensed && CATALOG_AGENTS.includes(x.code))),
    runs: runs.asReadonly(),
    loading: loading.asReadonly(),
    error: error.asReadonly(),
    reload,
    open: open.asReadonly(),
    openTry,
    input,
    fields,
    values: values.asReadonly(),
    setValue,
    advanced: advanced.asReadonly(),
    toggleAdvanced,
    lastRun: lastRun.asReadonly(),
    run,
    state: state.asReadonly(),
    approve,
    approving: approving.asReadonly(),
    approveError: approveError.asReadonly(),
  }
}

/** Agentes que responden con el catálogo (como en el backend). */
const CATALOG_AGENTS = ['atencion', 'rag', 'ventas', 'redes', 'multimedia']

export type PanelAgentsState = ReturnType<typeof usePanelAgents>

/** Lo que necesita el formulario de un agente (lo cumplen la pestaña de agentes y la sección de cada uno). */
export type AgentFormState = Pick<PanelAgentsState, 'run' | 'advanced' | 'fields' | 'values' | 'setValue' | 'input' | 'state' | 'toggleAdvanced' | 'lastRun'>
