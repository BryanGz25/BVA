/** Filtros y cifras de «Venta de agentes» en el panel de super administrador. */
import { money } from './agentStore'

export type SalesFilter = { company: string; status: string }

/** Filas de la empresa y el estado elegidos; vacío = todos. */
export function filterSales<T extends { tenantId: string | number; status?: string }>(
  rows: T[],
  { company, status }: SalesFilter,
): T[] {
  return rows.filter(
    (row) => (!company || String(row.tenantId) === company) && (!status || row.status === status),
  )
}

/** Empresas que aparecen en las listas, sin repetir y en orden alfabético. */
export function salesCompanies(rows: { tenantId: string | number; tenantName: string }[]) {
  const names = new Map(rows.map((row) => [String(row.tenantId), row.tenantName]))
  return [...names]
    .map(([id, name]) => ({ id, name }))
    .sort((a, b) => a.name.localeCompare(b.name, 'es'))
}

/** Cobrado menos costo de IA, con el porcentaje sobre lo cobrado (sin cobros no hay porcentaje). */
export function marginLabel(revenue: string, cost: string): string {
  const income = Number(revenue)
  const margin = income - Number(cost)
  return income > 0 ? `${money(margin)} (${Math.round((margin / income) * 100)} %)` : money(margin)
}

/** Porcentaje usado del cupo del periodo; desde 80 % conviene avisar a la empresa. */
export function quotaUsage(used: number, included: number, extra: number) {
  const total = included + extra
  const percent = total > 0 ? Math.round((used / total) * 100) : 0
  return { percent, level: percent >= 100 ? 'full' : percent >= 80 ? 'high' : 'ok' } as const
}
