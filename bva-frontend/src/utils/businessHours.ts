/** Horario de atención del panel: del formulario (una o dos franjas por día) a las franjas de la API y al revés. */

export type HoursRange = { weekday: number; opensAt: string; closesAt: string }
export type HoursRow = HoursRange & { id: string; staffId: string | null }
export type DayForm = { weekday: number; open: boolean; from1: string; to1: string; from2: string; to2: string }

/** Lunes primero, como se lee una semana de trabajo; la API usa 0 = domingo. */
export const WEEK = [1, 2, 3, 4, 5, 6, 0] as const

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/
const minutes = (hhmm: string) => (hhmm === '24:00' ? 1440 : Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5)))
/** «00:00» como cierre significa la medianoche del final del día. */
const closing = (hhmm: string) => (hhmm === '00:00' ? '24:00' : hhmm)

/** Formulario de la semana a partir de las franjas guardadas de un alcance (empresa o profesional). */
export function formFromRows(rows: readonly HoursRow[], staffId: string | null): DayForm[] {
  return WEEK.map((weekday) => {
    const ranges = rows
      .filter((r) => r.staffId === staffId && r.weekday === weekday)
      .sort((a, b) => minutes(a.opensAt) - minutes(b.opensAt))
    const close = (value: string | undefined) => (value === '24:00' ? '00:00' : (value ?? ''))
    return {
      weekday,
      open: ranges.length > 0,
      from1: ranges[0]?.opensAt ?? '08:00',
      to1: close(ranges[0]?.closesAt) || '17:00',
      from2: ranges[1]?.opensAt ?? '',
      to2: close(ranges[1]?.closesAt),
    }
  })
}

/** Franjas para la API, o el primer problema que ve la persona (en el día que lo tiene). */
export function rangesFromForm(days: readonly DayForm[], names: Record<number, string>): { ranges: HoursRange[] } | { problem: string } {
  const ranges: HoursRange[] = []
  for (const day of days) {
    if (!day.open) continue
    const name = names[day.weekday] ?? String(day.weekday)
    const pairs: Array<[string, string]> = [[day.from1, day.to1]]
    if (day.from2 || day.to2) pairs.push([day.from2, day.to2])
    let lastEnd = -1
    for (const [from, to] of pairs) {
      if (!HHMM.test(from) || !HHMM.test(to)) return { problem: `${name}: escriba las horas con el formato HH:MM` }
      const end = closing(to)
      if (minutes(end) <= minutes(from)) return { problem: `${name}: la hora de cierre debe ser después de la de apertura` }
      if (minutes(from) < lastEnd) return { problem: `${name}: la segunda franja debe empezar después de la primera` }
      lastEnd = minutes(end)
      ranges.push({ weekday: day.weekday, opensAt: from, closesAt: end })
    }
  }
  return { ranges }
}
