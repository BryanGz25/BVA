import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PATHS } from '../routing/paths'
import { useIdleSession } from './useIdleSession'
import { fetchAdminSession, logoutAdmin, type AdminProfile } from '../services/authService'
import { clearSession, isAuthError, markSession } from '../utils/sessionStore'

/** checking: preguntando · ok: con sesión · offline: sin servidor (modo demostración). */
export type AdminSessionStatus = 'checking' | 'ok' | 'offline'

/** Estado de navegación con que /ingresar avisa que la sesión se cerró por inactividad. */
export type ExpiredNotice = { expired: true }

/**
 * Protege el panel: pregunta al servidor si hay una sesión de super administrador.
 * - Con sesión: muestra el panel con el nombre de quien entró y vigila la inactividad
 *   (avisa el último minuto y cierra a los 5, igual que el servidor).
 * - Sin sesión (401/403): lleva a /ingresar.
 * - Sin servidor (error de red): deja ver la demostración con datos de ejemplo y lo avisa.
 */
export function useAdminSession() {
  const [status, setStatus] = useState<AdminSessionStatus>('checking')
  const [profile, setProfile] = useState<AdminProfile | null>(null)
  const navigate = useNavigate()

  useEffect(() => {
    const controller = new AbortController()
    fetchAdminSession(controller.signal)
      .then((admin) => {
        setProfile(admin)
        markSession('admin')
        setStatus('ok')
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        if (isAuthError(error)) {
          clearSession('admin')
          navigate(PATHS.login, { replace: true })
          return
        }
        setStatus('offline')
      })
    return () => controller.abort()
  }, [navigate])

  const logout = useCallback(async () => {
    try {
      await logoutAdmin()
    } finally {
      clearSession('admin')
      navigate(PATHS.login, { replace: true })
    }
  }, [navigate])

  const expire = useCallback(() => {
    const notice: ExpiredNotice = { expired: true }
    clearSession('admin')
    logoutAdmin()
      .catch(() => undefined)
      .finally(() => navigate(PATHS.login, { replace: true, state: notice }))
  }, [navigate])

  const ping = useCallback(async () => {
    await fetchAdminSession()
  }, [])

  const idle = useIdleSession({ enabled: status === 'ok', ping, onExpire: expire })

  return { status, profile, logout, idle }
}
