import { useState } from 'react'
import type { CrmRow } from '../utils/crm'
import { useCrmLoad } from './useCrmLoad'

/** Disponibilidad por fechas y ocupación de los próximos 30 días. */
export function useCrmAvailability() {
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [range, setRange] = useState<{ from: string; to: string } | null>(null)
  const result = useCrmLoad<{ items: CrmRow[] }>(range ? `/tourism/availability?from=${range.from}&to=${range.to}` : null)
  const occupancy = useCrmLoad<{ rate: number }>('/tourism/occupancy')
  const valid = Boolean(from && to && to > from)
  const search = () => {
    if (!valid) return
    if (range?.from === from && range.to === to) result.reload()
    else setRange({ from, to })
  }
  return { from, setFrom, to, setTo, valid, search, searched: Boolean(range), result, rate: occupancy.data?.rate }
}
