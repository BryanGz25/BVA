import { effect, signal } from '@angular/core'
import { PATHS } from '../routing/paths'
import { useIdleSession } from './useIdleSession'
import { useNavigate } from './useRouter'
import { HttpError, fetchAdminSession, logoutAdmin, type AdminProfile } from '../services/authService'
import { fetchMe } from '../services/tenantPanelService'
import { clearSession, markSession } from '../utils/sessionStore'

/** checking: preguntando · ok: con sesión · forbidden: sesión de empresa · offline: sin servidor (demostración). */
export type AdminSessionStatus = 'checking' | 'ok' | 'forbidden' | 'offline'

/** Estado de navegación con que /ingresar avisa que la sesión se cerró por inactividad. */
export type ExpiredNotice = { expired: true }

/**
 * Protege el panel: pregunta al servidor si hay una sesión de super administrador.
 * - Con sesión: muestra el panel con el nombre de quien entró y vigila la inactividad
 *   (avisa el último minuto y cierra a los 5, igual que el servidor).
 * - Sin sesión (401): lleva a /ingresar.
 * - Con sesión de empresa (403): muestra «Sin permiso» con el enlace a su panel.
 * - Sin servidor (error de red): deja ver la demostración con datos de ejemplo y lo avisa.
 */
export function useAdminSession() {
  const status = signal<AdminSessionStatus>('checking')
  const profile = signal<AdminProfile | null>(null)
  const navigate = useNavigate()

  const controller = new AbortController()
  effect((onCleanup) => onCleanup(() => controller.abort()))
  fetchAdminSession(controller.signal)
    .then((admin) => {
      profile.set(admin)
      markSession('admin')
      status.set('ok')
    })
    .catch((error: unknown) => {
      if (controller.signal.aborted) return
      if (error instanceof HttpError && error.status === 401) {
        clearSession('admin')
        void navigate(PATHS.login, { replace: true })
        return
      }
      if (error instanceof HttpError && error.status === 403) {
        // 403 con una sesión de empresa válida: se explica. Cualquier otro caso va a /ingresar.
        fetchMe(controller.signal)
          .then(() => status.set('forbidden'))
          .catch(() => !controller.signal.aborted && void navigate(PATHS.login, { replace: true }))
        return
      }
      status.set('offline')
    })

  const logout = async () => {
    try {
      await logoutAdmin()
    } finally {
      clearSession('admin')
      void navigate(PATHS.login, { replace: true })
    }
  }

  const expire = () => {
    const notice: ExpiredNotice = { expired: true }
    clearSession('admin')
    logoutAdmin()
      .catch(() => undefined)
      .finally(() => void navigate(PATHS.login, { replace: true, state: notice }))
  }

  const ping = async () => {
    await fetchAdminSession()
  }

  const idle = useIdleSession({ enabled: () => status() === 'ok', ping, onExpire: expire })

  return { status: status.asReadonly(), profile: profile.asReadonly(), logout, idle }
}
