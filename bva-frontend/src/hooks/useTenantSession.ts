import { effect, signal } from '@angular/core'
import { PATHS } from '../routing/paths'
import { useIdleSession } from './useIdleSession'
import { useNavigate } from './useRouter'
import { clearSession, isAuthError, markSession } from '../utils/sessionStore'
import { fetchMe, fetchTenant, logoutTenant, type TenantInfo, type TenantUser } from '../services/tenantPanelService'
import type { ExpiredNotice } from './useAdminSession'

export type TenantSessionStatus = 'checking' | 'ok' | 'error'

/**
 * Sesión del panel de una empresa: quién entró, su empresa y sus módulos. Sin sesión lleva a
 * /ingresar. Vigila la inactividad (aviso el último minuto, cierre a los 5, igual que el servidor).
 */
export function useTenantSession() {
  const status = signal<TenantSessionStatus>('checking')
  const user = signal<TenantUser | null>(null)
  const tenant = signal<TenantInfo | null>(null)
  const modules = signal<string[]>([])
  const navigate = useNavigate()

  const controller = new AbortController()
  effect((onCleanup) => onCleanup(() => controller.abort()))
  Promise.all([fetchMe(controller.signal), fetchTenant(controller.signal)])
    .then(([me, mine]) => {
      user.set(me)
      tenant.set(mine.tenant)
      modules.set(mine.modules)
      markSession('panel')
      status.set('ok')
    })
    .catch((error: unknown) => {
      if (controller.signal.aborted) return
      if (isAuthError(error)) {
        clearSession('panel')
        void navigate(PATHS.login, { replace: true })
        return
      }
      status.set('error')
    })

  const logout = async () => {
    try {
      await logoutTenant()
    } finally {
      clearSession('panel')
      void navigate(PATHS.login, { replace: true })
    }
  }

  const expire = () => {
    const notice: ExpiredNotice = { expired: true }
    clearSession('panel')
    logoutTenant()
      .catch(() => undefined)
      .finally(() => void navigate(PATHS.login, { replace: true, state: notice }))
  }

  const ping = async () => {
    await fetchMe()
  }

  const idle = useIdleSession({ enabled: () => status() === 'ok', ping, onExpire: expire })

  return {
    status: status.asReadonly(),
    user,
    tenant,
    modules: modules.asReadonly(),
    logout,
    idle,
    updateUser: (next: TenantUser) => user.set(next),
    updateTenant: (next: TenantInfo) => tenant.set(next),
  }
}

export type TenantSession = ReturnType<typeof useTenantSession>
