import { useCallback, useEffect, useState } from 'react'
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
  const [agents, setAgents] = useState<PanelAgent[]>([])
  const [quotaExhausted, setQuotaExhausted] = useState(false)
  const [configured, setConfigured] = useState(false)
  const [runs, setRuns] = useState<AgentRunView[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [tick, setTick] = useState(0)
  const [open, setOpen] = useState<string | null>(null)
  const [input, setInput] = useState('')
  const [state, setState] = useState<{
    status: 'idle' | 'sending' | 'ok' | 'error'
    message: string
  }>({ status: 'idle', message: '' })

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError(false)
    Promise.all([fetchAgents(controller.signal), fetchAgentRuns(controller.signal)])
      .then(([catalog, list]) => {
        // Primero los que tiene la empresa: es lo que más le interesa ver.
        setAgents([...catalog.agents].sort((a, b) => Number(b.licensed) - Number(a.licensed)))
        setConfigured(catalog.configured)
        setRuns(list)
      })
      .catch((e: unknown) => {
        if (!controller.signal.aborted && !reportUnauthorized(e)) setError(true)
      })
      .finally(() => !controller.signal.aborted && setLoading(false))
    return () => controller.abort()
  }, [tick])

  const reload = useCallback(() => setTick((n) => n + 1), [])
  const openTry = useCallback((agent: PanelAgent) => {
    setOpen((current) => (current === agent.slug ? null : agent.slug))
    setInput(JSON.stringify(agent.inputExample ?? {}, null, 2))
    setState({ status: 'idle', message: '' })
  }, [])

  const run = useCallback(async () => {
    if (!open) return
    let body: unknown
    try {
      body = JSON.parse(input)
    } catch {
      setState({ status: 'error', message: panel.agents.badJson })
      return
    }
    setQuotaExhausted(false)
    setState({ status: 'sending', message: '' })
    try {
      const result = await runAgent(open, body)
      setState({
        status: 'ok',
        message: result ? panel.agents.results[result.result] : panel.agents.done,
      })
      reload()
    } catch (e) {
      reportUnauthorized(e)
      setQuotaExhausted(e instanceof HttpError && e.code === 'quota_exhausted')
      setState({
        status: 'error',
        message: (e instanceof HttpError && e.detail) || panel.agents.failed,
      })
      reload()
    }
  }, [open, input, reload])

  const [approving, setApproving] = useState<string | null>(null)
  const [approveError, setApproveError] = useState('')
  /** Aprueba una ejecución que quedó en «revisar» (owner o admin) y la actualiza en la bitácora. */
  const approve = useCallback(async (id: string) => {
    setApproving(id)
    setApproveError('')
    try {
      const approved = await approveRun(id)
      setRuns((list) =>
        list.map((r) =>
          r.id === id
            ? { ...r, approvedBy: approved.approvedBy, approvedAt: approved.approvedAt }
            : r,
        ),
      )
    } catch (e) {
      reportUnauthorized(e)
      setApproveError((e instanceof HttpError && e.detail) || panelExtras.agents.approveFailed)
    } finally {
      setApproving(null)
    }
  }, [])

  return {
    quotaExhausted,
    agents,
    configured,
    runs,
    loading,
    error,
    reload,
    open,
    openTry,
    input,
    setInput,
    run,
    state,
    approve,
    approving,
    approveError,
  }
}
