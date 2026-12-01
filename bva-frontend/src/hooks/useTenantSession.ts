import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PATHS } from '../routing/paths'
import { useIdleSession } from './useIdleSession'
import { clearSession, isAuthError, markSession } from '../utils/sessionStore'
import { fetchMe, fetchTenant, logoutTenant, type TenantInfo, type TenantUser } from '../services/tenantPanelService'
import type { ExpiredNotice } from './useAdminSession'

export type TenantSessionStatus = 'checking' | 'ok' | 'error'

/**
 * Sesión del panel de una empresa: quién entró, su empresa y sus módulos. Sin sesión lleva a
 * /ingresar. Vigila la inactividad (aviso el último minuto, cierre a los 5, igual que el servidor).
 */
export function useTenantSession() {
  const [status, setStatus] = useState<TenantSessionStatus>('checking')
  const [user, setUser] = useState<TenantUser | null>(null)
  const [tenant, setTenant] = useState<TenantInfo | null>(null)
  const [modules, setModules] = useState<string[]>([])
  const navigate = useNavigate()

  useEffect(() => {
    const controller = new AbortController()
    Promise.all([fetchMe(controller.signal), fetchTenant(controller.signal)])
      .then(([me, mine]) => {
        setUser(me)
        setTenant(mine.tenant)
        setModules(mine.modules)
        markSession('panel')
        setStatus('ok')
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        if (isAuthError(error)) {
          clearSession('panel')
          navigate(PATHS.login, { replace: true })
          return
        }
        setStatus('error')
      })
    return () => controller.abort()
  }, [navigate])

  const logout = useCallback(async () => {
    try {
      await logoutTenant()
    } finally {
      clearSession('panel')
      navigate(PATHS.login, { replace: true })
    }
  }, [navigate])

  const expire = useCallback(() => {
    const notice: ExpiredNotice = { expired: true }
    clearSession('panel')
    logoutTenant()
      .catch(() => undefined)
      .finally(() => navigate(PATHS.login, { replace: true, state: notice }))
  }, [navigate])

  const ping = useCallback(async () => {
    await fetchMe()
  }, [])

  const idle = useIdleSession({ enabled: status === 'ok', ping, onExpire: expire })

  return { status, user, tenant, modules, logout, idle, updateUser: setUser, updateTenant: setTenant }
}

export type TenantSession = ReturnType<typeof useTenantSession>
