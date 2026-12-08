import { signal } from '@angular/core'
import type { CrmRow } from '../utils/crm'
import { useCrmLoad } from './useCrmLoad'

/** Disponibilidad por fechas y ocupación de los próximos 30 días. */
export function useCrmAvailability() {
  const from = signal('')
  const to = signal('')
  const range = signal<{ from: string; to: string } | null>(null)
  const result = useCrmLoad<{ items: CrmRow[] }>(() => {
    const r = range()
    return r ? `/tourism/availability?from=${r.from}&to=${r.to}` : null
  })
  const occupancy = useCrmLoad<{ rate: number }>(() => '/tourism/occupancy')
  const valid = () => Boolean(from() && to() && to() > from())
  const search = () => {
    if (!valid()) return
    const r = range()
    if (r?.from === from() && r.to === to()) result.reload()
    else range.set({ from: from(), to: to() })
  }
  return { from, to, valid, search, searched: () => Boolean(range()), result, rate: () => occupancy.data()?.rate }
}
