import { callWith, duplicates, listOf, unknownIds } from '../core/checks.js'
import { asObject, clip, dateOrDefault, optionalText, s } from '../core/schema.js'
import type { AgentDefinition, DispatchInfo, FleetInfo, RunMemory, WeatherReport } from '../core/types.js'
import { clima, despachosDelDia, flota } from './tools.js'

type Route = { camion: string; conductor: string; despachos: string[]; cargaKg: number; observaciones: string }
type Unassigned = { despachoId: string; motivo: string }
type Truck = FleetInfo['vehicles'][number]

const ACTIVE = ['pending', 'assigned']
/** Desde esta probabilidad de lluvia (%) el plan lleva alerta. */
const RAIN_ALERT = 60
/** Licencias que vencen dentro de estos días se avisan. */
const LICENSE_WARNING_DAYS = 30
const DAY_MS = 86_400_000

const dayDispatches = (memory: RunMemory) =>
  callWith<DispatchInfo[]>(memory, 'despachos_del_dia', (a) => a.fecha === memory.input.fecha)
const fleetData = (memory: RunMemory) => memory.results<FleetInfo>('flota').at(-1)

/** «c 111-111» y «C-111111» son la misma placa; «carlos  mora» y «Carlos Mora», el mismo conductor. */
const plateKey = (plate: string) => plate.toUpperCase().replace(/[^A-Z0-9]/g, '')
const nameKey = (name: string) => name.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase()
const time = (iso: string | null) => (iso ? new Date(iso).getTime() : null)
const hour = (iso: string) => new Date(iso).toISOString().slice(11, 16)

/** Camiones y conductores que se pueden usar ese día, indexados por su forma normalizada. */
function usableFleet(fleet: FleetInfo, fecha: string) {
  const trucks = new Map(fleet.vehicles.filter((v) => v.status === 'available').map((v) => [plateKey(v.plate), v]))
  const drivers = new Map(
    fleet.drivers
      .filter((d) => d.status === 'available' && (!d.licenseExpiresAt || d.licenseExpiresAt >= fecha))
      .map((d) => [nameKey(d.fullName), d]),
  )
  return { trucks, drivers }
}

const fits = (truck: Truck, weightKg: number) => !truck.capacityKg || weightKg <= truck.capacityKg

/** Pares de la ruta en orden imposible: uno vence antes de la hora del que va delante. */
function windowConflicts(ids: string[], byId: Map<string, DispatchInfo>): Array<[DispatchInfo, DispatchInfo]> {
  const stops = ids.map((id) => byId.get(id)).filter((d): d is DispatchInfo => Boolean(d))
  const conflicts: Array<[DispatchInfo, DispatchInfo]> = []
  stops.forEach((first, i) => {
    for (const later of stops.slice(i + 1)) {
      const deadline = time(later.windowEnd)
      if (deadline !== null && deadline < (time(first.scheduledFor) ?? 0)) conflicts.push([first, later])
    }
  })
  return conflicts
}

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
    'Cada despacho pending o assigned va exactamente una vez: en una ruta o en sinAsignar con un motivo concreto. Los entregados, fallidos o cancelados no entran.',
    'Usa solo camiones available (por placa) y conductores available (por nombre exacto) con licencia vigente. Un camión y un conductor por ruta, sin repetirlos.',
    'No pases la capacidad de carga (kg) del camión. Agrupa por zona: una ruta por zona o zonas vecinas.',
    'Ordena las entregas de cada ruta por hora: un despacho cuya ventana (windowEnd) cierra antes de la hora de otro va primero.',
    'Si queda un camión y un conductor libres, no dejes despachos sin asignar que quepan en ese camión.',
    'Si un despacho ya tiene camión o conductor (assigned), mantenlo salvo que no sea posible y explica el cambio en observaciones.',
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

    const { trucks, drivers } = usableFleet(fleet, String(memory.input.fecha))
    const byId = new Map(dispatches.map((d) => [d.id, d]))
    const weight = (id: string) => byId.get(id)?.weightKg ?? 0
    for (const route of routes) {
      const truck = trucks.get(plateKey(route.camion))
      if (!truck) problems.push(`El camión ${route.camion} no existe o no está disponible`)
      if (!drivers.has(nameKey(route.conductor))) problems.push(`El conductor ${route.conductor} no está disponible o tiene la licencia vencida`)
      const load = route.despachos.reduce((sum, id) => sum + weight(id), 0)
      if (truck?.capacityKg && load > truck.capacityKg) problems.push(`La ruta del camión ${route.camion} lleva ${load} kg y su capacidad es ${truck.capacityKg} kg`)
      if (route.despachos.length === 0) problems.push(`La ruta del camión ${route.camion} no tiene despachos`)
      for (const [first, later] of windowConflicts(route.despachos, byId)) {
        problems.push(`En la ruta del camión ${route.camion}, ${later.reference} cierra a las ${hour(later.windowEnd!)} y va después de ${first.reference} (${hour(first.scheduledFor)}): cambia el orden`)
      }
    }
    const repeatedTrucks = duplicates(routes.map((r) => plateKey(r.camion)))
    if (repeatedTrucks.length) problems.push(`Camiones usados en más de una ruta: ${listOf(repeatedTrucks)}`)
    const repeatedDrivers = duplicates(routes.map((r) => nameKey(r.conductor)))
    if (repeatedDrivers.length) problems.push(`Conductores en más de una ruta: ${listOf(repeatedDrivers)}`)

    const blank = unassigned.filter((u) => !u.motivo.trim()).map((u) => u.despachoId)
    if (blank.length) problems.push(`Indica el motivo de los despachos sin asignar: ${listOf(blank)}`)
    // Con un camión y un conductor libres, un despacho que cabe no se queda sin ruta.
    const busyTrucks = new Set(routes.map((r) => plateKey(r.camion)))
    const busyDrivers = new Set(routes.map((r) => nameKey(r.conductor)))
    const freeTrucks = [...trucks.entries()].filter(([key]) => !busyTrucks.has(key)).map(([, truck]) => truck)
    const hasFreeDriver = [...drivers.keys()].some((key) => !busyDrivers.has(key))
    if (hasFreeDriver) {
      for (const u of unassigned) {
        if (!byId.has(u.despachoId)) continue
        const spare = freeTrucks.find((truck) => fits(truck, weight(u.despachoId)))
        if (spare) problems.push(`${byId.get(u.despachoId)!.reference} cabe en el camión ${spare.plate}, que quedó libre: asígnalo`)
      }
    }
    return problems
  },
  finalize(output, memory) {
    const dispatches = dayDispatches(memory) ?? []
    const fleet = fleetData(memory) ?? { vehicles: [], drivers: [] }
    const fecha = String(memory.input.fecha)
    const byId = new Map(dispatches.map((d) => [d.id, d]))
    const active = dispatches.filter((d) => ACTIVE.includes(d.status))
    const activeIds = new Set(active.map((d) => d.id))
    const plates = new Map(fleet.vehicles.map((v) => [plateKey(v.plate), v.plate]))
    const names = new Map(fleet.drivers.map((d) => [nameKey(d.fullName), d.fullName]))
    const alerts: string[] = []

    // Ningún id inventado ni repetido llega al cliente; lo que la IA olvidó queda para asignar a mano.
    const placed = new Set<string>()
    const keep = (id: string) => {
      if (!activeIds.has(id) || placed.has(id)) return false
      placed.add(id)
      return true
    }
    const rutas = (output.rutas as Route[]).map((r) => {
      const ids = r.despachos.filter(keep)
      return {
        ...r,
        camion: plates.get(plateKey(r.camion)) ?? r.camion,
        conductor: names.get(nameKey(r.conductor)) ?? r.conductor,
        despachos: ids,
        cargaKg: ids.reduce((sum, id) => sum + (byId.get(id)?.weightKg ?? 0), 0),
        paradas: ids.map((id) => {
          const d = byId.get(id)!
          return { id, referencia: d.reference, destino: d.destination, zona: d.zone, desde: d.scheduledFor, hasta: d.windowEnd }
        }),
      }
    })
    const sinAsignar = (output.sinAsignar as Unassigned[])
      .filter((u) => keep(u.despachoId))
      .map((u) => ({ ...u, referencia: byId.get(u.despachoId)!.reference, motivo: u.motivo.trim() || 'Sin motivo indicado' }))
    for (const d of active.filter((d) => !placed.has(d.id))) {
      sinAsignar.push({ despachoId: d.id, referencia: d.reference, motivo: 'No quedó en el plan: asígnelo a mano' })
    }

    const noWeight = rutas.flatMap((r) => r.despachos).filter((id) => byId.get(id)?.weightKg == null)
    if (noWeight.length) alerts.push(`Sin peso registrado (la carga real puede ser mayor): ${listOf(noWeight.map((id) => byId.get(id)!.reference))}`)

    for (const r of rutas) {
      const changed = r.despachos
        .map((id) => byId.get(id)!)
        .filter((d) => (d.vehicle && plateKey(d.vehicle) !== plateKey(r.camion)) || (d.driver && nameKey(d.driver) !== nameKey(r.conductor)))
      if (changed.length) alerts.push(`El plan cambia la asignación actual de ${listOf(changed.map((d) => d.reference))} (pasa al camión ${r.camion} con ${r.conductor})`)
    }

    const limit = new Date(new Date(`${fecha}T00:00:00.000Z`).getTime() + LICENSE_WARNING_DAYS * DAY_MS).toISOString().slice(0, 10)
    for (const r of rutas) {
      const driver = fleet.drivers.find((d) => d.fullName === r.conductor)
      if (driver?.licenseExpiresAt && driver.licenseExpiresAt <= limit) alerts.push(`La licencia de ${driver.fullName} vence el ${driver.licenseExpiresAt}`)
    }

    const available = fleet.vehicles.filter((v) => v.status === 'available')
    const largest = Math.max(...available.map((v) => v.capacityKg ?? Infinity))
    const tooHeavy = active.filter((d) => (d.weightKg ?? 0) > largest)
    if (!available.length && active.length) alerts.push('No hay camiones disponibles para este día')
    else if (tooHeavy.length) alerts.push(`No caben en ningún camión disponible: ${listOf(tooHeavy.map((d) => d.reference))}`)

    if (memory.input.lugar) {
      const report = memory.results<WeatherReport>('clima').at(-1)
      const day = report?.days.find((d) => d.date === fecha)
      if (!report) alerts.push(`No se pudo consultar el clima de ${memory.input.lugar}`)
      else if (day?.rainProbability != null && day.rainProbability >= RAIN_ALERT) {
        alerts.push(`Probabilidad de lluvia de ${day.rainProbability} % en ${report.place}: prevea atrasos y proteja la carga`)
      }
    }

    // Las alertas de la IA se conservan; las del código se agregan sin repetir.
    const own = (output.alertas as string[]).map((a) => a.trim()).filter(Boolean)
    const rainSaid = own.some((a) => /lluvia/i.test(a))
    const extra = alerts.filter((a) => !(rainSaid && a.startsWith('Probabilidad de lluvia')))
    return { ...output, rutas, sinAsignar, alertas: [...new Set([...own, ...extra])] }
  },
  review(output) {
    if ((output.sinAsignar as unknown[]).length) return 'Hay despachos sin asignar'
    return (output.alertas as unknown[]).length ? 'El plan tiene alertas' : null
  },
}
