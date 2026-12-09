import { effect, signal } from '@angular/core'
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

export type Load<T> = {
  data: () => T | null
  loading: () => boolean
  error: () => boolean
  reload: () => void
}

/**
 * Carga un recurso del panel con estados de carga y error, y permite recargarlo. `fetcher` puede
 * leer señales (p. ej. la página): si cambian, vuelve a cargar.
 */
export function usePanelResource<T>(fetcher: (signal: AbortSignal) => Promise<T>, enabled: () => boolean = () => true): Load<T> {
  const data = signal<T | null>(null)
  // `enabled()` puede leer entradas del componente: no se evalúa al crearlo, sino en el efecto.
  const loading = signal(true)
  const error = signal(false)
  const tick = signal(0)
  effect((onCleanup) => {
    tick()
    if (!enabled()) {
      loading.set(false)
      return
    }
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    loading.set(true)
    error.set(false)
    fetcher(controller.signal)
      .then((value) => data.set(value))
      .catch((e: unknown) => {
        // 401 a mitad de sesión: la sesión abierta se cierra y lleva a /ingresar.
        if (!controller.signal.aborted && !reportUnauthorized(e)) error.set(true)
      })
      .finally(() => !controller.signal.aborted && loading.set(false))
  })
  return { data, loading, error, reload: () => tick.update((n) => n + 1) }
}

type SendState = { status: 'idle' | 'sending' | 'ok' | 'error'; message: string }

/** Solicitudes que dejaron los clientes de la empresa en su página, por páginas de 20. */
export function usePanelRequests() {
  const page = signal(1)
  const res = usePanelResource<{ items: TenantRequest[]; total: number; page: number }>((s) => fetchRequests(page(), s))
  return {
    ...res,
    page: page.asReadonly(),
    pages: () => Math.max(1, Math.ceil((res.data()?.total ?? 0) / 20)),
    setPage: (n: number) => page.set(n),
  }
}

const EMPTY_MEMBER = { fullName: '', email: '', password: '', role: 'agent' as TenantRole, area: 'general' as UserArea }

/** Equipo: lista de usuarios y alta de una persona nueva (solo owner o admin). */
export function usePanelTeam(enabled: () => boolean) {
  const users = usePanelResource<TenantUser[]>(fetchUsers, enabled)
  const form = signal({ ...EMPTY_MEMBER })
  const state = signal<SendState>({ status: 'idle', message: '' })

  const change = (key: keyof typeof EMPTY_MEMBER, value: string) => form.update((f) => ({ ...f, [key]: value }))
  const submit = async () => {
    const current = form()
    if (!current.fullName.trim() || !current.email.trim() || current.password.length < 12) {
      state.set({ status: 'error', message: panel.team.required })
      return
    }
    state.set({ status: 'sending', message: '' })
    try {
      await createTeamUser(current)
      state.set({ status: 'ok', message: panel.team.added(current.fullName.trim()) })
      form.set({ ...EMPTY_MEMBER })
      users.reload()
    } catch (error) {
      reportUnauthorized(error)
      state.set({ status: 'error', message: (error instanceof HttpError && error.detail) || panel.team.failed })
    }
  }

  return { users, form, change, submit, state: state.asReadonly() }
}

/** Privacidad: historial de bajas y la solicitud de baja con contraseña y confirmación. */
export function usePanelPrivacy() {
  const history = usePanelResource<DeletionRequest[]>(fetchDeletionRequests)
  const password = signal('')
  const reason = signal('')
  const confirmed = signal(false)
  const state = signal<SendState>({ status: 'idle', message: '' })

  const submit = async () => {
    if (!password() || !confirmed()) {
      state.set({ status: 'error', message: panel.privacy.required })
      return
    }
    state.set({ status: 'sending', message: '' })
    try {
      await requestDeletion(password(), reason())
      state.set({ status: 'ok', message: panel.privacy.sent })
      password.set('')
      reason.set('')
      confirmed.set(false)
      history.reload()
    } catch (error) {
      reportUnauthorized(error)
      state.set({ status: 'error', message: (error instanceof HttpError && error.detail) || panel.privacy.failed })
    }
  }

  return { history, password, reason, confirmed, submit, state: state.asReadonly() }
}

/** Descarga un archivo de texto generado en el navegador (no se envía nada). `type` es su tipo MIME. */
export function downloadFile(name: string, content: string, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  // Se revoca después: algunos navegadores empiezan la descarga de forma diferida.
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
