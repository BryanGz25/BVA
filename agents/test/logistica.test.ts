import { test } from 'node:test'
import assert from 'node:assert/strict'
import { findAgent, runAgent, type AgentOutput, type DispatchInfo, type FleetInfo } from '../src/index.js'
import { call, clock, ctx, final, reply, scriptedLlm, type Call } from './fixtures.js'

/**
 * Planificador de despachos con casos difíciles: ventanas horarias, camiones libres, despachos
 * ya asignados, lluvia y una IA que inventa o se le olvidan despachos.
 */
const FECHA = '2026-11-25'
const d = (id: string, zone: string, hour: string, weightKg: number | null, extra: Partial<DispatchInfo> = {}): DispatchInfo => ({
  id, reference: `D-${id}`, destination: zone, zone, scheduledFor: `${FECHA}T${hour}:00.000Z`, windowEnd: null, weightKg, status: 'pending', vehicle: null, driver: null, ...extra,
})
const DISPATCHES: DispatchInfo[] = [
  d('1', 'Heredia', '14:00', 800, { windowEnd: `${FECHA}T14:30:00.000Z` }),
  d('2', 'Heredia', '15:00', 700),
  d('3', 'Cartago', '16:00', null, { status: 'assigned', vehicle: 'C-222222', driver: 'Luis Jiménez' }),
  d('4', 'Alajuela', '14:00', 400),
  d('5', 'Alajuela', '13:00', 100, { status: 'delivered' }),
]
const FLEET: FleetInfo = {
  vehicles: [
    { id: '1', plate: 'C-111111', name: 'Isuzu', capacityKg: 2000, status: 'available' },
    { id: '2', plate: 'C-222222', name: 'Hino', capacityKg: 1000, status: 'available' },
    { id: '3', plate: 'C-333333', name: 'Nissan', capacityKg: 1500, status: 'available' },
  ],
  drivers: [
    { id: '1', fullName: 'Carlos Mora', status: 'available', licenseExpiresAt: '2026-12-10' },
    { id: '2', fullName: 'Luis Jiménez', status: 'available', licenseExpiresAt: null },
    { id: '3', fullName: 'Ana Solís', status: 'available', licenseExpiresAt: '2028-01-01' },
  ],
}

async function plan(input: Record<string, unknown>, script: Array<Call[] | AgentOutput>, rain: number | null = null) {
  const agent = findAgent('logistica')!
  const llm = scriptedLlm(script.map((step) => (Array.isArray(step) ? reply(step) : final(step))))
  const data = {
    ...ctx.data,
    dispatchesBetween: async () => DISPATCHES,
    fleet: async () => FLEET,
    weather: async (place: string) => ({ place, region: null, days: [{ date: FECHA, summary: 'Lluvia', tempMax: 24, tempMin: 17, rainProbability: rain }] }),
  }
  const outcome = await runAgent(agent, agent.parseInput(input, clock), { ...ctx, data }, llm.llm)
  return { outcome, problems: (i: number) => String(llm.requests[i]?.messages.at(-1)?.content) }
}
const route = (camion: string, conductor: string, despachos: string[]) => ({ camion, conductor, despachos, cargaKg: 0, observaciones: '' })
const lookup = [call('despachos_del_dia', { fecha: FECHA }), call('flota', {})]

test('logística: ventana horaria, sin motivo y camión libre obligan a corregir', async () => {
  const { outcome, problems } = await plan({ fecha: FECHA }, [
    lookup,
    {
      rutas: [route('C-111111', 'Carlos Mora', ['2', '1']), route('C-222222', 'Luis Jiménez', ['3'])],
      sinAsignar: [{ despachoId: '4', motivo: ' ' }], alertas: [], resumen: '',
    },
    {
      rutas: [route('c 111 111', 'carlos  mora', ['1', '2']), route('C-222222', 'Luis Jiménez', ['3']), route('C-333333', 'Ana Solís', ['4'])],
      sinAsignar: [], alertas: [], resumen: 'Tres rutas',
    },
  ])
  const first = problems(2)
  assert.match(first, /D-1 cierra a las 14:30 y va después de D-2 \(15:00\)/)
  assert.match(first, /motivo de los despachos sin asignar: 4/)
  assert.match(first, /D-4 cabe en el camión C-333333, que quedó libre/)
  // Placa y nombre escritos distinto se aceptan y salen como en la base.
  const rutas = outcome.output?.rutas as Array<{ camion: string; conductor: string; cargaKg: number; paradas: Array<{ referencia: string }> }>
  assert.equal(rutas[0].camion, 'C-111111')
  assert.equal(rutas[0].conductor, 'Carlos Mora')
  assert.deepEqual(rutas.map((r) => r.cargaKg), [1500, 0, 400])
  assert.deepEqual(rutas[0].paradas.map((p) => p.referencia), ['D-1', 'D-2'])
  const alertas = outcome.output?.alertas as string[]
  assert.ok(alertas.some((a) => /Sin peso registrado.*D-3/.test(a)))
  assert.ok(alertas.some((a) => /licencia de Carlos Mora vence el 2026-12-10/.test(a)))
  assert.equal(outcome.result, 'revisar')
})

test('logística: si la IA no corrige, nada inventado llega y lo olvidado queda para asignar a mano', async () => {
  const wrong = { rutas: [route('C-111111', 'Ana Solís', ['1', '1', '99', '5'])], sinAsignar: [], alertas: [], resumen: '' }
  const { outcome } = await plan({ fecha: FECHA }, [lookup, wrong, wrong, wrong])
  assert.equal(outcome.result, 'revisar')
  assert.match(String(outcome.reviewReason), /Verificación pendiente/)
  const rutas = outcome.output?.rutas as Array<{ despachos: string[] }>
  assert.deepEqual(rutas[0].despachos, ['1'])
  const sinAsignar = outcome.output?.sinAsignar as Array<{ despachoId: string; motivo: string }>
  assert.deepEqual(sinAsignar.map((u) => u.despachoId), ['2', '3', '4'])
  assert.ok(sinAsignar.every((u) => /asígnelo a mano/.test(u.motivo)))
})

test('logística: avisa la lluvia y el cambio de una asignación que ya existía', async () => {
  const { outcome } = await plan({ fecha: FECHA, lugar: 'Heredia' }, [
    [...lookup, call('clima', { lugar: 'Heredia', dias: 1 })],
    {
      rutas: [route('C-111111', 'Carlos Mora', ['1', '2']), route('C-333333', 'Ana Solís', ['3', '4'])],
      sinAsignar: [], alertas: [], resumen: 'Dos rutas',
    },
  ], 80)
  const alertas = outcome.output?.alertas as string[]
  assert.ok(alertas.some((a) => /lluvia de 80 % en Heredia/.test(a)))
  assert.ok(alertas.some((a) => /cambia la asignación actual de D-3/.test(a)))
})

test('logística: sin clima disponible lo avisa en vez de fallar', async () => {
  const agent = findAgent('logistica')!
  const llm = scriptedLlm([
    reply([...lookup, call('clima', { lugar: 'Heredia', dias: 1 })]),
    final({ rutas: [route('C-111111', 'Carlos Mora', ['1', '2']), route('C-222222', 'Luis Jiménez', ['3']), route('C-333333', 'Ana Solís', ['4'])], sinAsignar: [], alertas: [], resumen: '' }),
  ])
  const data = { ...ctx.data, dispatchesBetween: async () => DISPATCHES, fleet: async () => FLEET, weather: async () => { throw new Error('sin red') } }
  const outcome = await runAgent(agent, agent.parseInput({ fecha: FECHA, lugar: 'Heredia' }, clock), { ...ctx, data }, llm.llm)
  assert.ok((outcome.output?.alertas as string[]).some((a) => /No se pudo consultar el clima de Heredia/.test(a)))
})
