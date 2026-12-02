import { client } from '../content/es'
import { formatColones } from './pricing'

const ORDER = Object.keys(client.moduleNames)

/** Nombre corto de un módulo en el panel (Clientes, Agenda, Reservas…). */
export const moduleName = (id: string): string => client.moduleNames[id] ?? id

/** Módulos en orden lógico (clientes → agenda → reservas → tienda → promociones → IA). */
export const sortModules = <T extends string>(ids: readonly T[]): T[] =>
  [...ids].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b))

const MONEY: readonly string[] = client.moneyKpis

/** Cifras de un módulo como tarjetas: etiqueta en español y colones donde corresponde. */
export function kpiTiles(
  moduleKey: string,
  summary: Record<string, number>,
): { label: string; value: string }[] {
  const labels = client.kpis[moduleKey] ?? {}
  return Object.keys(labels)
    .filter((key) => key in summary)
    .map((key) => ({
      label: labels[key],
      value: MONEY.includes(key) ? formatColones(summary[key]) : String(summary[key]),
    }))
}
