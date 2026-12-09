import { useCallback, useState } from 'react'
import { useAction } from './useResource'
import { bulkTenantStatus, type ApiTenantStatus, type Id } from '../services/adminTenantService'
import { adminLive } from '../content/es'

const text = adminLive.companies.bulk

/** Filtro de la sección Correos con las empresas elegidas: «empresas:3-8-12». */
export const MAIL_TENANTS_PREFIX = 'empresas:'
export const mailFilterFor = (ids: readonly Id[]) => `${MAIL_TENANTS_PREFIX}${ids.join('-')}`

/**
 * Selección de varias empresas de la lista y lo que se puede hacer con ellas: cambiarles el estado
 * (con confirmación) o abrir Correos ya filtrado. `onDone` recarga la lista.
 */
export function useCompanyBulk(onDone: () => void) {
  const [selected, setSelected] = useState<string[]>([])
  const [status, setStatus] = useState<ApiTenantStatus | ''>('')
  const [reason, setReason] = useState('')
  const [notice, setNotice] = useState('')
  const action = useAction(adminLive.saveError)

  const toggle = useCallback((id: Id) => {
    const key = String(id)
    setSelected((list) => (list.includes(key) ? list.filter((v) => v !== key) : [...list, key]))
  }, [])
  /** Marca todas las de la página; si ya lo estaban, las desmarca. */
  const togglePage = useCallback((ids: readonly Id[]) => {
    const keys = ids.map(String)
    setSelected((list) => (keys.every((k) => list.includes(k)) ? list.filter((v) => !keys.includes(v)) : [...new Set([...list, ...keys])]))
  }, [])
  const clear = useCallback(() => setSelected([]), [])

  const apply = async () => {
    if (!status || selected.length === 0) return
    if (!window.confirm(text.confirm(selected.length, adminLive.tenantStatus[status]))) return
    setNotice('')
    let message = ''
    const ok = await action.run(async () => {
      const result = await bulkTenantStatus(selected, status, reason.trim() || null)
      message = text.done(result.updated, result.skipped)
    })
    if (!ok) return
    setNotice(message)
    setSelected([])
    setStatus('')
    setReason('')
    onDone()
  }

  const state = notice && action.state.status === 'ok' ? { status: 'ok' as const, message: notice } : action.state
  return { selected, isSelected: (id: Id) => selected.includes(String(id)), toggle, togglePage, clear, status, setStatus, reason, setReason, apply, state, busy: action.busy }
}

export type CompanyBulk = ReturnType<typeof useCompanyBulk>
