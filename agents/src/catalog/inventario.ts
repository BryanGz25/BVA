import { callWith, round2 } from '../core/checks.js'
import { asObject, clip, dateRange, integer, localDate, s } from '../core/schema.js'
import type { AgentDefinition, ProductMovement, RunMemory } from '../core/types.js'
import { movimientoInventario } from './tools.js'

/** Días de existencias por debajo de los cuales un producto va en `urgentes`. */
const URGENT_DAYS = 3

const periodData = (memory: RunMemory) =>
  callWith<ProductMovement[]>(memory, 'movimiento_inventario', (a) => a.desde === memory.input.desde && a.hasta === memory.input.hasta)

/**
 * Inventario: qué reponer antes de que se agote y qué está quieto en bodega.
 * Las cifras (venta diaria, días restantes, cantidad sugerida) se calculan en código; la IA
 * solo interpreta y redacta el resumen.
 */
export const inventario: AgentDefinition = {
  code: 'inventario',
  slug: 'inventory',
  name: 'Alertas de inventario',
  area: 'Operaciones',
  description: 'Calcula cuántos días de existencias quedan por producto, sugiere qué reponer y detecta lo que no se vende.',
  roles: ['owner', 'admin', 'agent'],
  inputExample: { dias: 30, diasCobertura: 15 },
  parseInput(raw, clock) {
    const body = asObject(raw)
    const dias = integer(body.dias, 'dias', 7, 180, 30)
    const now = clock?.now ?? new Date()
    const timezone = clock?.timezone ?? 'America/Costa_Rica'
    const hasta = localDate(now, timezone)
    const desde = localDate(now, timezone, -(dias - 1))
    dateRange(desde, hasta)
    return { desde, hasta, dias, diasCobertura: integer(body.diasCobertura, 'diasCobertura', 3, 90, 15) }
  },
  summarize: (input) => clip(`Inventario de los últimos ${input.dias} días, cobertura ${input.diasCobertura} días`),
  instructions: [
    'Tu tarea: revisar el inventario con movimiento_inventario usando EXACTAMENTE desde y hasta de la entrada.',
    'ventaDiaria = unidades vendidas / dias. diasRestantes = existencias / ventaDiaria.',
    'Reponer: productos con diasRestantes menor que diasCobertura; cantidadSugerida = ventaDiaria × diasCobertura − existencias, hacia arriba.',
    'sinMovimiento: productos con existencias y cero ventas. En el resumen explica qué hacer primero (las cifras se recalculan solas).',
  ].join('\n'),
  tools: [movimientoInventario],
  requiredTools: ['movimiento_inventario'],
  output: s.object({
    reponer: s.array(
      s.object({
        sku: s.string(),
        producto: s.string(),
        existencias: s.integer(),
        ventaDiaria: s.number(),
        diasRestantes: s.number(),
        cantidadSugerida: s.integer(),
      }),
    ),
    sinMovimiento: s.array(s.object({ sku: s.string(), producto: s.string(), existencias: s.integer() })),
    resumen: s.string(),
  }),
  verify: (_output, memory) =>
    periodData(memory) ? [] : [`Consulta movimiento_inventario con desde ${memory.input.desde} y hasta ${memory.input.hasta}`],
  finalize(output, memory) {
    const data = periodData(memory)
    if (!data) return output
    const days = memory.input.dias as number
    const coverage = memory.input.diasCobertura as number
    const reponer = data
      .filter((p) => p.unitsSold > 0)
      .map((p) => {
        const daily = p.unitsSold / days
        return {
          sku: p.sku,
          producto: p.name,
          existencias: p.stock,
          ventaDiaria: round2(daily),
          diasRestantes: round2(p.stock / daily),
          cantidadSugerida: Math.max(0, Math.ceil(daily * coverage - p.stock)),
        }
      })
      .filter((p) => p.diasRestantes < coverage)
      .sort((a, b) => a.diasRestantes - b.diasRestantes)
    const sinMovimiento = data.filter((p) => p.unitsSold === 0 && p.stock > 0).map((p) => ({ sku: p.sku, producto: p.name, existencias: p.stock }))
    // Lo que se agota en 3 días o menos es una alerta visible (campo y resumen), no una revisión.
    const urgentes = reponer.filter((p) => p.diasRestantes <= URGENT_DAYS)
    const resumen = urgentes.length
      ? `Urgente: ${urgentes.map((p) => p.producto).join(', ')} se ${urgentes.length === 1 ? 'agota' : 'agotan'} en ${URGENT_DAYS} días o menos. ${String(output.resumen)}`
      : output.resumen
    return { ...output, reponer, sinMovimiento, urgentes, resumen }
  },
  review: () => null,
}
