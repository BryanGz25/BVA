import { computed, effect, signal, untracked } from '@angular/core'
import { HttpError } from '../services/httpClient'
import { crmSend } from '../services/crmService'
import { useCrmLoad } from './useCrmLoad'
import { formFromRows, rangesFromForm, type DayForm, type HoursRow } from '../utils/businessHours'
import { crm } from '../content/es'

export type Closure = { id: string; staffId: string | null; fromDate: string; toDate: string; reason: string | null }
/** Reglas de las citas que agenda el bot (aprobación, plazo para cambios y topes). */
export type AgendaRules = { bookingApproval: boolean; changeCutoffHours: number; approvalHoldHours: number; maxBotAppointments: number }
type HoursView = { timezone: string; configured: boolean; hours: HoursRow[]; closures: Closure[]; settings?: AgendaRules }

const text = crm.hours
const problemOf = (e: unknown) => (e instanceof HttpError && e.detail ? e.detail : text.failed)

/** Horario de atención (empresa o un profesional) y días cerrados, con validación antes de guardar. */
export function useBusinessHours() {
  const view = useCrmLoad<HoursView>(() => '/agenda/hours')
  const staff = useCrmLoad<{ items: Array<{ id: string; fullName: string; isActive: boolean }> }>(() => '/agenda/staff')
  const scope = signal<string | null>(null)
  const days = signal<DayForm[]>([])
  const status = signal<{ kind: 'idle' | 'saving' | 'ok' | 'error'; message: string }>({ kind: 'idle', message: '' })

  // Al cargar o al cambiar de empresa a profesional, el formulario parte de lo guardado.
  effect(() => {
    const rows = view.data()?.hours ?? []
    const current = scope()
    untracked(() => days.set(formFromRows(rows, current)))
  })

  const setDay = (weekday: number, patch: Partial<DayForm>) =>
    days.update((list) => list.map((d) => (d.weekday === weekday ? { ...d, ...patch } : d)))

  const save = async () => {
    const result = rangesFromForm(days(), text.days)
    if ('problem' in result) return status.set({ kind: 'error', message: result.problem })
    status.set({ kind: 'saving', message: '' })
    try {
      await crmSend('PUT', '/agenda/hours', { staffId: scope(), days: result.ranges })
      status.set({ kind: 'ok', message: text.saved })
      view.reload()
    } catch (e) {
      status.set({ kind: 'error', message: problemOf(e) })
    }
  }

  const closureError = signal('')
  const addClosure = async (fromDate: string, toDate: string, reason: string, staffId: string | null) => {
    if (!fromDate || !toDate || toDate < fromDate) return closureError.set(text.badRange)
    closureError.set('')
    try {
      await crmSend('POST', '/agenda/closures', { fromDate, toDate, reason: reason.trim() || null, staffId })
      view.reload()
    } catch (e) {
      closureError.set(problemOf(e))
    }
  }
  const removeClosure = async (id: string) => {
    try {
      await crmSend('DELETE', `/agenda/closures/${encodeURIComponent(id)}`)
      view.reload()
    } catch (e) {
      closureError.set(problemOf(e))
    }
  }

  const rules = signal<AgendaRules | null>(null)
  const rulesStatus = signal<{ kind: 'idle' | 'saving' | 'ok' | 'error'; message: string }>({ kind: 'idle', message: '' })
  effect(() => {
    const saved = view.data()?.settings ?? null
    untracked(() => rules.set(saved))
  })
  const setRule = (patch: Partial<AgendaRules>) => rules.update((r) => (r ? { ...r, ...patch } : r))
  const saveRules = async () => {
    const current = rules()
    if (!current) return
    rulesStatus.set({ kind: 'saving', message: '' })
    try {
      await crmSend('PUT', '/agenda/settings', current)
      rulesStatus.set({ kind: 'ok', message: text.rulesSaved })
    } catch (e) {
      rulesStatus.set({ kind: 'error', message: problemOf(e) })
    }
  }

  const people = computed(() => (staff.data()?.items ?? []).filter((p) => p.isActive))
  const nameOf = (staffId: string | null) => (staffId ? (people().find((p) => p.id === staffId)?.fullName ?? '') : text.company)

  return {
    view, people, nameOf, scope, days: days.asReadonly(), setDay, save, status: status.asReadonly(),
    closures: computed(() => view.data()?.closures ?? []), addClosure, removeClosure, closureError: closureError.asReadonly(),
    rules: rules.asReadonly(), setRule, saveRules, rulesStatus: rulesStatus.asReadonly(),
  }
}

export type BusinessHoursState = ReturnType<typeof useBusinessHours>
