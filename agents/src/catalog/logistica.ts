import { callWith, duplicates, listOf, unknownIds } from '../core/checks.js'
import { asObject, clip, dateOrDefault, optionalText, s } from '../core/schema.js'
import type { AgentDefinition, DispatchInfo, FleetInfo, RunMemory } from '../core/types.js'
import { clima, despachosDelDia, flota } from './tools.js'

type Route = { camion: string; conductor: string; despachos: string[]; cargaKg: number; observaciones: string }
type Unassigned = { despachoId: string; motivo: string }

const ACTIVE = ['pending', 'assigned']
const dayDispatches = (memory: RunMemory) =>
  callWith<DispatchInfo[]>(memory, 'despachos_del_dia', (a) => a.fecha === memory.input.fecha)
const fleetData = (memory: RunMemory) => memory.results<FleetInfo>('flota').at(-1)

/**
 * Logística: arma el plan de rutas del día (camión, conductor y orden de entregas).
 * Es un plan: no cambia asignaciones en la base de datos; una persona lo confirma.
 */
export const logistica: AgentDefinition = {
  code: 'logistica',
  slug: 'logistics',
  name: 'Planificador de despachos',
  area: 'Logística',
  description: 'Agrupa los despachos del día por zona, asigna camión y conductor según capacidad y propone el orden de entrega.',
  roles: ['owner', 'admin', 'agent'],
  inputExample: { fecha: '2026-11-25', lugar: 'San José' },
  parseInput(raw, clock) {
    const body = asObject(raw)
    return { fecha: dateOrDefault(body.fecha, 'fecha', clock, 1), lugar: optionalText(body.lugar, 'el lugar', { max: 80 }) }
  },
  summarize: (input) => clip(`Rutas del ${input.fecha}${input.lugar ? ` (${input.lugar})` : ''}`),
  instructions: [
    'Tu tarea: planear las rutas del día de la entrada. Consulta despachos_del_dia (con esa fecha) y flota.',
    'Cada despacho pending o assigned va exactamente una vez: en una ruta o en sinAsignar con el motivo. Los entregados, fallidos o cancelados no entran.',
    'Usa solo camiones available (por placa) y conductores available (por nombre exacto) con licencia vigente. Un camión y un conductor por ruta, sin repetirlos.',
    'No pases la capacidad de carga (kg) del camión. Agrupa por zona y respeta las ventanas horarias.',
    'Si la entrada trae lugar, consulta clima y avisa en alertas si hay alta probabilidad de lluvia.',
  ].join('\n'),
  tools: [despachosDelDia, flota, clima],
  requiredTools: ['despachos_del_dia', 'flota'],
  maxSteps: 10,
  output: s.object({
    rutas: s.array(
      s.object({
        camion: s.string('Placa'),
        conductor: s.string(),
        despachos: s.array(s.string('Id del despacho, en orden de entrega')),
        cargaKg: s.number(),
        observaciones: s.string(),
      }),
    ),
    sinAsignar: s.array(s.object({ despachoId: s.string(), motivo: s.string() })),
    alertas: s.array(s.string()),
    resumen: s.string(),
  }),
  verify(output, memory) {
    const dispatches = dayDispatches(memory)
    const fleet = fleetData(memory)
    if (!dispatches) return [`Consulta despachos_del_dia con la fecha ${memory.input.fecha}`]
    if (!fleet) return ['Consulta flota']
    const routes = output.rutas as Route[]
    const unassigned = output.sinAsignar as Unassigned[]
    const active = dispatches.filter((d) => ACTIVE.includes(d.status))
    const used = [...routes.flatMap((r) => r.despachos), ...unassigned.map((u) => u.despachoId)]
    const problems: string[] = []

    const invented = unknownIds(used, active.map((d) => d.id))
    if (invented.length) problems.push(`Estos despachos no existen o no están pendientes: ${listOf(invented)}`)
    const repeated = duplicates(used)
    if (repeated.length) problems.push(`Despachos repetidos: ${listOf(repeated)}`)
    const missing = active.map((d) => d.id).filter((id) => !used.includes(id))
    if (missing.length) problems.push(`Faltan estos despachos: ${listOf(missing)}`)

    const fecha = String(memory.input.fecha)
    const trucks = new Map(fleet.vehicles.filter((v) => v.status === 'available').map((v) => [v.plate, v]))
    const drivers = new Set(
      fleet.drivers.filter((d) => d.status === 'available' && (!d.licenseExpiresAt || d.licenseExpiresAt >= fecha)).map((d) => d.fullName),
    )
    const weight = new Map(dispatches.map((d) => [d.id, d.weightKg ?? 0]))
    for (const route of routes) {
      const truck = trucks.get(route.camion)
      if (!truck) problems.push(`El camión ${route.camion} no existe o no está disponible`)
      if (!drivers.has(route.conductor)) problems.push(`El conductor ${route.conductor} no está disponible o tiene la licencia vencida`)
      const load = route.despachos.reduce((sum, id) => sum + (weight.get(id) ?? 0), 0)
      if (truck?.capacityKg && load > truck.capacityKg) problems.push(`La ruta del camión ${route.camion} lleva ${load} kg y su capacidad es ${truck.capacityKg} kg`)
      if (route.despachos.length === 0) problems.push(`La ruta del camión ${route.camion} no tiene despachos`)
    }
    const repeatedTrucks = duplicates(routes.map((r) => r.camion))
    if (repeatedTrucks.length) problems.push(`Camiones usados en más de una ruta: ${listOf(repeatedTrucks)}`)
    const repeatedDrivers = duplicates(routes.map((r) => r.conductor))
    if (repeatedDrivers.length) problems.push(`Conductores en más de una ruta: ${listOf(repeatedDrivers)}`)
    return problems
  },
  finalize(output, memory) {
    const weight = new Map((dayDispatches(memory) ?? []).map((d) => [d.id, d.weightKg ?? 0]))
    return {
      ...output,
      rutas: (output.rutas as Route[]).map((r) => ({ ...r, cargaKg: r.despachos.reduce((sum, id) => sum + (weight.get(id) ?? 0), 0) })),
    }
  },
  review(output) {
    if ((output.sinAsignar as unknown[]).length) return 'Hay despachos sin asignar'
    return (output.alertas as unknown[]).length ? 'El plan tiene alertas' : null
  },
}
