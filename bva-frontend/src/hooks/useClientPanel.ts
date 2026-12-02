import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PATHS } from '../routing/paths'
import { HttpError } from '../services/httpClient'
import {
  fetchClientOverview,
  fetchModuleData,
  logoutClient,
  type ClientOverview,
  type ModuleData,
  type ModuleKey,
} from '../services/clientService'
import { sortModules } from '../utils/clientKpis'
import { clearSession, markSession } from '../utils/sessionStore'

export type ClientTab = 'overview' | 'plan' | ModuleKey
export type ClientStatus = 'checking' | 'ok' | 'offline'
type Section = { status: 'loading' | 'ok' | 'error'; data?: ModuleData }

const isSessionError = (error: unknown) =>
  error instanceof HttpError && (error.status === 401 || error.status === 403)

/**
 * Panel del cliente: pide su resumen al entrar y los datos de cada módulo la primera vez que se
 * abre. Sin sesión de empresa lleva a /ingresar.
 */
export function useClientPanel() {
  const navigate = useNavigate()
  const [status, setStatus] = useState<ClientStatus>('checking')
  const [overview, setOverview] = useState<ClientOverview | null>(null)
  const [tab, setTab] = useState<ClientTab>('overview')
  const [sections, setSections] = useState<Partial<Record<ModuleKey, Section>>>({})
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    fetchClientOverview(controller.signal)
      .then((data) => {
        setOverview({ ...data, modules: sortModules(data.modules) })
        setStatus('ok')
        markSession('panel')
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        if (isSessionError(error)) {
          clearSession('panel')
          navigate(PATHS.login, { replace: true })
        } else setStatus('offline')
      })
    return () => controller.abort()
  }, [navigate, attempt])

  const isModule = tab !== 'overview' && tab !== 'plan'
  /** Módulos ya pedidos (o en camino): cada uno se pide una sola vez. */
  const requested = useRef(new Set<ModuleKey>())
  const [reload, setReload] = useState(0)

  useEffect(() => {
    const asked = requested.current
    if (tab === 'overview' || tab === 'plan' || asked.has(tab)) return
    const key = tab
    asked.add(key)
    const controller = new AbortController()
    let settled = false
    setSections((s) => ({ ...s, [key]: { status: 'loading' } }))
    fetchModuleData(key, controller.signal)
      .then((data) => setSections((s) => ({ ...s, [key]: { status: 'ok', data } })))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        // Sesión vencida: de vuelta al ingreso. Otro error: se puede reintentar.
        if (error instanceof HttpError && error.status === 401) {
          clearSession('panel')
          navigate(PATHS.login, { replace: true })
          return
        }
        setSections((s) => ({ ...s, [key]: { status: 'error' } }))
      })
      .finally(() => {
        settled = true
      })
    return () => {
      // Si se cambia de sección antes de que llegue, se cancela y se vuelve a pedir al regresar.
      if (settled) return
      controller.abort()
      asked.delete(key)
    }
  }, [tab, reload, navigate])

  /** Vuelve a pedir lo que falló: el resumen o la sección abierta. */
  const retry = useCallback(() => {
    if (status === 'offline') {
      setStatus('checking')
      setAttempt((n) => n + 1)
    } else if (tab !== 'overview' && tab !== 'plan') {
      requested.current.delete(tab)
      setReload((n) => n + 1)
    }
  }, [status, tab])

  const logout = useCallback(async () => {
    try {
      await logoutClient()
    } finally {
      clearSession('panel')
      navigate(PATHS.login, { replace: true })
    }
  }, [navigate])

  return {
    status,
    overview,
    tab,
    setTab,
    section: isModule ? sections[tab] : undefined,
    retry,
    logout,
  }
}

export type ClientPanelApi = ReturnType<typeof useClientPanel>
