/**
 * Cálculos de planilla según el Código de Trabajo de Costa Rica, con el salario mensual y la fecha de
 * ingreso. Funciones puras. Son estimaciones: suponen el mismo salario todo el periodo y no restan las
 * vacaciones ya disfrutadas.
 */

/** Periodo del aguinaldo que se paga en el año de `today`: 1 de diciembre anterior al 30 de noviembre. */
export function aguinaldoPeriod(today: string): { from: string; to: string; payBy: string } {
  const year = Number(today.slice(0, 4))
  return { from: `${year - 1}-12-01`, to: `${year}-11-30`, payBy: `${year}-12-20` }
}

const monthIndex = (day: string) => Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1

/** Meses completos entre dos fechas AAAA-MM-DD (un mes empezado cuenta si se trabajó desde el día 1). */
export function monthsBetween(from: string, to: string): number {
  if (to < from) return 0
  let months = monthIndex(to) - monthIndex(from)
  if (Number(to.slice(8, 10)) >= Number(from.slice(8, 10)) - 1) months += 1
  return Math.max(0, months)
}

/** Aguinaldo: la doceava parte de lo ganado en el periodo. */
export function aguinaldo(monthlySalary: number, hiredOn: string | null, today: string): number {
  const { from, to } = aguinaldoPeriod(today)
  const start = hiredOn && hiredOn > from ? hiredOn : from
  const months = Math.min(12, monthsBetween(start, to))
  return Math.round(((monthlySalary * months) / 12) * 100) / 100
}

/** Vacaciones ganadas desde el ingreso: dos semanas (12 días hábiles) por cada 50 semanas, proporcional. */
export function vacationDays(hiredOn: string | null, today: string): number {
  if (!hiredOn || hiredOn > today) return 0
  const weeks = (new Date(`${today}T00:00:00Z`).getTime() - new Date(`${hiredOn}T00:00:00Z`).getTime()) / (7 * 86_400_000)
  return Math.floor((weeks / 50) * 12)
}
