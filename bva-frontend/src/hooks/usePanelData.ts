import { useCallback, useEffect, useState } from 'react'
import { HttpError } from '../services/httpClient'
import {
  createTeamUser,
  fetchDeletionRequests,
  fetchRequests,
  fetchUsers,
  requestDeletion,
  type DeletionRequest,
  type TenantRequest,
  type TenantRole,
  type TenantUser,
  type UserArea,
} from '../services/tenantPanelService'
import { reportUnauthorized } from '../utils/sessionStore'
import { panel } from '../content/es'

type Load<T> = { data: T | null; loading: boolean; error: boolean; reload: () => void }

/** Carga un recurso del panel con estados de carga y error, y permite recargarlo. */
export function useResource<T>(fetcher: (signal: AbortSignal) => Promise<T>, enabled = true): Load<T> {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(enabled)
  const [error, setError] = useState(false)
  const [tick, setTick] = useState(0)
  useEffect(() => {
    if (!enabled) return undefined
    const controller = new AbortController()
    setLoading(true)
    setError(false)
    fetcher(controller.signal)
      .then((value) => setData(value))
      .catch((e: unknown) => {
        // 401 a mitad de sesión: la sesión abierta se cierra y lleva a /ingresar.
        if (!controller.signal.aborted && !reportUnauthorized(e)) setError(true)
      })
      .finally(() => !controller.signal.aborted && setLoading(false))
    return () => controller.abort()
  }, [fetcher, enabled, tick])
  const reload = useCallback(() => setTick((n) => n + 1), [])
  return { data, loading, error, reload }
}

/** Solicitudes que dejaron los clientes de la empresa en su página, por páginas de 20. */
export function usePanelRequests() {
  const [page, setPage] = useState(1)
  const fetcher = useCallback((signal: AbortSignal) => fetchRequests(page, signal), [page])
  const res = useResource<{ items: TenantRequest[]; total: number; page: number }>(fetcher)
  const pages = Math.max(1, Math.ceil((res.data?.total ?? 0) / 20))
  return { ...res, page, pages, setPage }
}

const EMPTY_MEMBER = { fullName: '', email: '', password: '', role: 'agent' as TenantRole, area: 'general' as UserArea }

/** Equipo: lista de usuarios y alta de una persona nueva (solo owner o admin). */
export function usePanelTeam(enabled: boolean) {
  const users = useResource<TenantUser[]>(fetchUsers, enabled)
  const [form, setForm] = useState(EMPTY_MEMBER)
  const [state, setState] = useState<{ status: 'idle' | 'sending' | 'ok' | 'error'; message: string }>({ status: 'idle', message: '' })

  const change = useCallback((key: keyof typeof EMPTY_MEMBER, value: string) => setForm((f) => ({ ...f, [key]: value })), [])
  const submit = useCallback(async () => {
    if (!form.fullName.trim() || !form.email.trim() || form.password.length < 12) {
      setState({ status: 'error', message: panel.team.required })
      return
    }
    setState({ status: 'sending', message: '' })
    try {
      await createTeamUser(form)
      setState({ status: 'ok', message: panel.team.added(form.fullName.trim()) })
      setForm(EMPTY_MEMBER)
      users.reload()
    } catch (error) {
      reportUnauthorized(error)
      setState({ status: 'error', message: (error instanceof HttpError && error.detail) || panel.team.failed })
    }
  }, [form, users])

  return { users, form, change, submit, state }
}

/** Privacidad: historial de bajas y la solicitud de baja con contraseña y confirmación. */
export function usePanelPrivacy() {
  const history = useResource<DeletionRequest[]>(fetchDeletionRequests)
  const [password, setPassword] = useState('')
  const [reason, setReason] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [state, setState] = useState<{ status: 'idle' | 'sending' | 'ok' | 'error'; message: string }>({ status: 'idle', message: '' })

  const submit = useCallback(async () => {
    if (!password || !confirmed) {
      setState({ status: 'error', message: panel.privacy.required })
      return
    }
    setState({ status: 'sending', message: '' })
    try {
      await requestDeletion(password, reason)
      setState({ status: 'ok', message: panel.privacy.sent })
      setPassword('')
      setReason('')
      setConfirmed(false)
      history.reload()
    } catch (error) {
      reportUnauthorized(error)
      setState({ status: 'error', message: (error instanceof HttpError && error.detail) || panel.privacy.failed })
    }
  }, [password, reason, confirmed, history])

  return { history, password, setPassword, reason, setReason, confirmed, setConfirmed, submit, state }
}

/** Descarga un archivo de texto generado en el navegador (no se envía nada). */
export function downloadFile(name: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  // Se revoca después: algunos navegadores empiezan la descarga de forma diferida.
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
