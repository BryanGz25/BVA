import { computed, signal } from '@angular/core'
import { useAction, useResource } from './useResource'
import { blockIp, fetchAuditLogs, fetchBlocks, fetchLogins, fetchSessions, releaseBlock, revokeSession } from '../services/adminSecurityService'
import type { Id } from '../services/adminTenantService'
import { adminLive } from '../content/es'

/** Bitácora de movimientos (filtro por acción) e historial de ingresos, cada uno con sus páginas. */
export function useAdminAudit() {
  const action = signal('')
  const page = signal(1)
  const onlyFailed = signal(false)
  const loginPage = signal(1)
  const logs = useResource((abort) => fetchAuditLogs({ action: action().trim(), page: page() }, abort))
  const logins = useResource((abort) => fetchLogins({ onlyFailed: onlyFailed(), page: loginPage() }, abort))
  const filterAction = (value: string) => {
    action.set(value)
    page.set(1)
  }
  const filterFailed = (value: boolean) => {
    onlyFailed.set(value)
    loginPage.set(1)
  }
  return {
    logs, action, filterAction, page, setPage: (p: number) => page.set(p), pages: computed(() => Math.max(1, Math.ceil((logs.data()?.total ?? 0) / 25))),
    logins, onlyFailed, filterFailed, loginPage, setLoginPage: (p: number) => loginPage.set(p),
    loginPages: computed(() => Math.max(1, Math.ceil((logins.data()?.total ?? 0) / 15))),
  }
}

/** Bloqueos (liberar y bloquear una IP) y sesiones abiertas (cerrarlas). */
export function useAdminSecurity() {
  const blocks = useResource(fetchBlocks)
  const sessions = useResource(fetchSessions)
  const action = useAction(adminLive.saveError)
  const ip = signal('')
  const reason = signal('')

  const release = async (id: Id) => {
    if (await action.run(() => releaseBlock(id), adminLive.security.released)) blocks.reload()
  }
  const block = async () => {
    if (!ip().trim() || !reason().trim()) {
      action.fail(adminLive.security.required)
      return
    }
    if (await action.run(() => blockIp(ip().trim(), reason().trim()), adminLive.security.blocked)) {
      ip.set('')
      reason.set('')
      blocks.reload()
    }
  }
  const revoke = async (id: string) => {
    if (await action.run(() => revokeSession(id), adminLive.security.revoked)) sessions.reload()
  }
  return { blocks, sessions, ip, setIp: (v: string) => ip.set(v), reason, setReason: (v: string) => reason.set(v), release, block, revoke, state: action.state, busy: action.busy }
}
