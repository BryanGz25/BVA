import { callWith, duplicates, listOf, unknownIds } from '../core/checks.js'
import { asObject, clip, integer, localDate, s } from '../core/schema.js'
import type { AgentDefinition, ClientHealth, RunMemory } from '../core/types.js'
import { estadoClientes } from './tools.js'

type Client = { empresa: string; riesgo: string; motivo: string; accion: string }

const periodData = (memory: RunMemory) =>
  callWith<ClientHealth[]>(memory, 'estado_clientes', (a) => a.desde === memory.input.desde && a.hasta === memory.input.hasta)

/**
 * Panel interno de BVA: salud de cada empresa cliente (renovación, uso, errores) y riesgo de
 * abandono. Solo para la empresa de BVA y solo con cifras agregadas: nunca lee datos operativos.
 */
export const seguimiento: AgentDefinition = {
  code: 'seguimiento',
  slug: 'clients',
  name: 'Seguimiento de clientes BVA',
  area: 'BVA (interno)',
  description: 'Resume la salud de cada empresa cliente: renovación, uso de agentes y errores, y propone la siguiente acción.',
  roles: ['owner', 'admin'],
  platformOnly: true,
  inputExample: { dias: 30 },
  parseInput(raw, clock) {
    const body = asObject(raw)
    const dias = integer(body.dias, 'dias', 7, 90, 30)
    const now = clock?.now ?? new Date()
    const timezone = clock?.timezone ?? 'America/Costa_Rica'
    return { dias, desde: localDate(now, timezone, -(dias - 1)), hasta: localDate(now, timezone) }
  },
  summarize: (input) => clip(`Salud de clientes, últimos ${input.dias} días`),
  instructions: [
    'Tu tarea: revisar con estado_clientes (EXACTAMENTE desde y hasta de la entrada) cómo está cada empresa cliente de BVA.',
    'Incluye cada empresa una vez, con su nombre exacto.',
    'Riesgo alto: suscripción past_due o cancelled, renovación en 7 días o menos con poco uso, o muchos errores. Medio: uso bajo o en prueba cerca de vencer. Bajo: el resto.',
    'Para cada empresa con riesgo medio o alto propone una acción concreta del equipo de BVA (llamada, capacitación, revisar un agente con errores, ofrecer un módulo).',
  ].join('\n'),
  tools: [estadoClientes],
  requiredTools: ['estado_clientes'],
  output: s.object({
    clientes: s.array(
      s.object({ empresa: s.string(), riesgo: s.enum(['alto', 'medio', 'bajo']), motivo: s.string(), accion: s.string() }),
    ),
    resumen: s.string(),
  }),
  verify(output, memory) {
    const data = periodData(memory)
    if (!data) return [`Consulta estado_clientes con desde ${memory.input.desde} y hasta ${memory.input.hasta}`]
    const names = (output.clientes as Client[]).map((c) => c.empresa)
    const problems: string[] = []
    const invented = unknownIds(names, data.map((c) => c.tenant))
    if (invented.length) problems.push(`Estas empresas no existen: ${listOf(invented)}`)
    const repeated = duplicates(names)
    if (repeated.length) problems.push(`Empresas repetidas: ${listOf(repeated)}`)
    const missing = data.map((c) => c.tenant).filter((name) => !names.includes(name))
    if (missing.length) problems.push(`Faltan estas empresas: ${listOf(missing)}`)
    return problems
  },
  finalize(output, memory) {
    // Red de seguridad: una suscripción vencida o cancelada siempre es riesgo alto.
    const byName = new Map((periodData(memory) ?? []).map((c) => [c.tenant, c]))
    const order = { alto: 0, medio: 1, bajo: 2 } as Record<string, number>
    return {
      ...output,
      clientes: (output.clientes as Client[])
        .map((c) => {
          const status = byName.get(c.empresa)?.subscriptionStatus
          return status === 'past_due' || status === 'cancelled' ? { ...c, riesgo: 'alto' } : c
        })
        .sort((a, b) => order[a.riesgo] - order[b.riesgo]),
    }
  },
  review: () => null,
}
