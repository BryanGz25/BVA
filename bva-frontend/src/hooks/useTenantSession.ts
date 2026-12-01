import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PATHS } from '../routing/paths'
import { useIdleSession } from './useIdleSession'
import { HttpError } from '../services/httpClient'
import { fetchMe, fetchTenant, logoutTenant, type TenantInfo, type TenantUser } from '../services/tenantPanelService'
import type { ExpiredNotice } from './useAdminSession'
import { savePanel } from '../services/sessionHint'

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
        setStatus('ok')
        savePanel('client')
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        if (error instanceof HttpError && (error.status === 401 || error.status === 403)) {
          savePanel(null)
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
      savePanel(null)
      navigate(PATHS.login, { replace: true })
    }
  }, [navigate])

  const expire = useCallback(() => {
    const notice: ExpiredNotice = { expired: true }
    savePanel(null)
    logoutTenant()
      .catch(() => undefined)
      .finally(() => navigate(PATHS.login, { replace: true, state: notice }))
  }, [navigate])

  const ping = useCallback(async () => {
    await fetchMe()
  }, [])

  const idle = useIdleSession({ enabled: status === 'ok', ping, onExpire: expire })

  return { status, user, tenant, modules, logout, idle }
}

export type TenantSession = ReturnType<typeof useTenantSession>
