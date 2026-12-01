import { useCallback, useState } from 'react'
import { useAction, useResource } from './useResource'
import {
  blockIp,
  fetchAuditLogs,
  fetchBlocks,
  fetchLogins,
  fetchSessions,
  releaseBlock,
  revokeSession,
} from '../services/adminSecurityService'
import type { Id } from '../services/adminTenantService'
import { adminLive } from '../content/es'

/** Bitácora de movimientos (filtro por acción) e historial de ingresos, cada uno con sus páginas. */
export function useAdminAudit() {
  const [action, setActionText] = useState('')
  const [page, setPage] = useState(1)
  const [onlyFailed, setOnlyFailed] = useState(false)
  const [loginPage, setLoginPage] = useState(1)
  const logsFetcher = useCallback((signal: AbortSignal) => fetchAuditLogs({ action: action.trim(), page }, signal), [action, page])
  const loginsFetcher = useCallback((signal: AbortSignal) => fetchLogins({ onlyFailed, page: loginPage }, signal), [onlyFailed, loginPage])
  const logs = useResource(logsFetcher)
  const logins = useResource(loginsFetcher)
  const filterAction = useCallback((value: string) => {
    setActionText(value)
    setPage(1)
  }, [])
  const filterFailed = useCallback((value: boolean) => {
    setOnlyFailed(value)
    setLoginPage(1)
  }, [])
  return {
    logs, action, filterAction, page, setPage, pages: Math.max(1, Math.ceil((logs.data?.total ?? 0) / 25)),
    logins, onlyFailed, filterFailed, loginPage, setLoginPage, loginPages: Math.max(1, Math.ceil((logins.data?.total ?? 0) / 15)),
  }
}

/** Bloqueos (liberar y bloquear una IP) y sesiones abiertas (cerrarlas). */
export function useAdminSecurity() {
  const blocks = useResource(fetchBlocks)
  const sessions = useResource(fetchSessions)
  const action = useAction(adminLive.saveError)
  const [ip, setIp] = useState('')
  const [reason, setReason] = useState('')

  const release = async (id: Id) => {
    if (await action.run(() => releaseBlock(id), adminLive.security.released)) blocks.reload()
  }
  const block = async () => {
    if (!ip.trim() || !reason.trim()) {
      action.fail(adminLive.security.required)
      return
    }
    if (await action.run(() => blockIp(ip.trim(), reason.trim()), adminLive.security.blocked)) {
      setIp('')
      setReason('')
      blocks.reload()
    }
  }
  const revoke = async (id: string) => {
    if (await action.run(() => revokeSession(id), adminLive.security.revoked)) sessions.reload()
  }
  return { blocks, sessions, ip, setIp, reason, setReason, release, block, revoke, state: action.state, busy: action.busy }
}
