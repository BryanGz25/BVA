import { computed, signal } from '@angular/core'
import { useAction, type ActionState } from './useResource'
import { bulkTenantStatus, type ApiTenantStatus, type Id } from '../services/adminTenantService'
import { adminLive } from '../content/es'

const text = adminLive.companies.bulk

/** Filtro de la sección Correos con las empresas elegidas: «empresas:3-8-12». */
export const MAIL_TENANTS_PREFIX = 'empresas:'
export const mailFilterFor = (ids: readonly Id[]) => `${MAIL_TENANTS_PREFIX}${ids.join('-')}`

/**
 * Selección de varias empresas de la lista y lo que se puede hacer con ellas: cambiarles el estado
 * (primero pide confirmar) o abrir Correos ya filtrado. `onDone` recarga la lista.
 */
export function useCompanyBulk(onDone: () => void) {
  const selected = signal<string[]>([])
  const status = signal<ApiTenantStatus | ''>('')
  const reason = signal('')
  const notice = signal('')
  const confirming = signal(false)
  const action = useAction(adminLive.saveError)

  const toggle = (id: Id) => {
    const key = String(id)
    selected.update((list) => (list.includes(key) ? list.filter((v) => v !== key) : [...list, key]))
  }
  /** Marca todas las de la página; si ya lo estaban, las desmarca. */
  const togglePage = (ids: readonly Id[]) => {
    const keys = ids.map(String)
    selected.update((list) => (keys.every((k) => list.includes(k)) ? list.filter((v) => !keys.includes(v)) : [...new Set([...list, ...keys])]))
  }
  const clear = () => {
    selected.set([])
    confirming.set(false)
  }

  /** Primer clic: pide confirmar. Segundo: aplica. */
  const apply = async () => {
    const chosen = status()
    if (!chosen || selected().length === 0) return
    if (!confirming()) return confirming.set(true)
    confirming.set(false)
    notice.set('')
    let message = ''
    const ok = await action.run(async () => {
      const result = await bulkTenantStatus(selected(), chosen, reason().trim() || null)
      message = text.done(result.updated, result.skipped)
    })
    if (!ok) return
    notice.set(message)
    selected.set([])
    status.set('')
    reason.set('')
    onDone()
  }

  const state = computed<ActionState>(() => (notice() && action.state().status === 'ok' ? { status: 'ok', message: notice() } : action.state()))
  return {
    selected: selected.asReadonly(),
    isSelected: (id: Id) => selected().includes(String(id)),
    toggle, togglePage, clear, status, reason, confirming, cancel: () => confirming.set(false), apply, state, busy: action.busy,
  }
}

export type CompanyBulk = ReturnType<typeof useCompanyBulk>
