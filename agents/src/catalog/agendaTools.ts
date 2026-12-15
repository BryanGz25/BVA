import { AgentInputError, optionalText, s, text } from '../core/schema.js'
import type { AgendaChange, AvailableSlot, BookingResult, RunMemory, ToolDefinition } from '../core/types.js'
import { disponibilidad, verifiedCustomers, type AvailabilityResult, type VerifiedContact } from './tools.js'

/**
 * Agendar, reprogramar y cancelar (solo con módulo de citas y horario configurado). Cada ejecución
 * tiene su propia sesión: la IA solo puede usar los `slotId` que devolvió `disponibilidad` y los
 * `citaId` que devolvieron `citas_de_cliente` o `agendar_cita` en esa misma ejecución. El cliente
 * sale siempre del contacto verificado del canal, nunca de lo que escriba la IA.
 */
export type AgendaSession = { slots: Set<string>; citas: Set<string> }

export const newAgendaSession = (): AgendaSession => ({ slots: new Set(), citas: new Set() })

const UNVERIFIED = 'Para agendar, mover o cancelar se necesita el número verificado del chat; aquí no hay. Ofrece que una persona de la empresa lo haga.'
const slotFrom = (session: AgendaSession, raw: unknown) => {
  const slotId = text(raw, 'el slotId', { max: 120 })
  if (!session.slots.has(slotId)) throw new AgentInputError('Ese slotId no salió de disponibilidad en esta conversación: consulta disponibilidad de nuevo y usa uno de sus huecos')
  return slotId
}
const citaFrom = (session: AgendaSession, raw: unknown) => {
  const citaId = text(raw, 'el citaId', { max: 20 })
  if (!session.citas.has(citaId)) throw new AgentInputError('Ese citaId no salió de citas_de_cliente en esta conversación: consulta citas_de_cliente primero')
  return citaId
}

/** Envuelve una herramienta para recordar lo que devolvió. */
const tracking = (tool: ToolDefinition, keep: (result: unknown) => void): ToolDefinition => ({
  ...tool,
  async execute(args, ctx, signal) {
    const result = await tool.execute(args, ctx, signal)
    keep(result)
    return result
  },
})

/** `citas_de_cliente` que recuerda los ids de las citas que mostró. */
export const trackAppointments = (tool: ToolDefinition, session: AgendaSession) =>
  tracking(tool, (rows) => {
    if (Array.isArray(rows)) for (const row of rows) session.citas.add(String((row as { id?: unknown }).id))
  })

export const AGENDA_TOOL_NAMES = ['agendar_cita', 'reprogramar_cita', 'cancelar_cita'] as const

const definitions = {
  agendar_cita: {
    description:
      'Agenda una cita en un hueco que devolvió disponibilidad en este mensaje. Usa el slotId exacto. Si la persona no es cliente, pásale su nombre (solo el nombre, no pidas otros datos).',
    parameters: s.object(
      { slotId: s.string('slotId de disponibilidad'), nombre: s.nullableString('Nombre de la persona, si no es cliente'), nota: s.nullableString('Qué necesita, en una frase') },
      ['slotId', 'nombre', 'nota'],
    ),
  },
  reprogramar_cita: {
    description: 'Mueve una cita de la persona (citaId de citas_de_cliente) a un hueco de disponibilidad (slotId). Si falta poco para la cita, responde requierePersona.',
    parameters: s.object({ citaId: s.string('citaId de citas_de_cliente'), slotId: s.string('slotId de disponibilidad') }),
  },
  cancelar_cita: {
    description: 'Cancela una cita de la persona (citaId de citas_de_cliente). Si falta poco para la cita, responde requierePersona.',
    parameters: s.object({ citaId: s.string('citaId de citas_de_cliente'), motivo: s.nullableString('Motivo, si lo dio') }, ['citaId', 'motivo']),
  },
}

const blocked = (name: keyof typeof definitions): ToolDefinition => ({
  name, requires: 'agenda', ...definitions[name],
  execute: async () => {
    throw new AgentInputError(UNVERIFIED)
  },
})

/**
 * Herramientas de agenda de una ejecución. Sin contacto verificado, agendar, mover y cancelar
 * existen pero solo responden que hace falta el número verificado.
 */
export function agendaToolsFor(contact: VerifiedContact | null, session: AgendaSession): ToolDefinition[] {
  const slots = tracking(disponibilidad, (r) => {
    for (const slot of (r as Partial<AvailabilityResult>)?.huecos ?? []) session.slots.add(slot.slotId)
  })
  if (!contact?.telefono) return [slots, blocked('agendar_cita'), blocked('reprogramar_cita'), blocked('cancelar_cita')]
  const phone = contact.telefono
  const ownIds = async (ctx: Parameters<ToolDefinition['execute']>[1]) => (await verifiedCustomers(ctx, contact)).map((c) => String(c.id))
  const afterChange = (r: AgendaChange, slotId: string | null) => {
    if (r.cita) session.citas.add(r.cita.citaId)
    if (slotId && r.hecho) session.slots.delete(slotId)
    return r
  }
  return [
    slots,
    {
      name: 'agendar_cita', requires: 'agenda', ...definitions.agendar_cita,
      async execute(args, ctx): Promise<BookingResult> {
        const slotId = slotFrom(session, args.slotId)
        const result = await ctx.data.bookAppointment({
          slotId, phone,
          name: optionalText(args.nombre, 'el nombre', { max: 80 }),
          notes: optionalText(args.nota, 'la nota', { max: 300 }),
        })
        session.slots.delete(slotId)
        session.citas.add(result.citaId)
        return result
      },
    },
    {
      name: 'reprogramar_cita', requires: 'agenda', ...definitions.reprogramar_cita,
      async execute(args, ctx): Promise<AgendaChange> {
        const appointmentId = citaFrom(session, args.citaId)
        const slotId = slotFrom(session, args.slotId)
        return afterChange(await ctx.data.rescheduleAppointment({ customerIds: await ownIds(ctx), appointmentId, slotId }), slotId)
      },
    },
    {
      name: 'cancelar_cita', requires: 'agenda', ...definitions.cancelar_cita,
      async execute(args, ctx): Promise<AgendaChange> {
        const appointmentId = citaFrom(session, args.citaId)
        return afterChange(await ctx.data.cancelAppointment({ customerIds: await ownIds(ctx), appointmentId, reason: optionalText(args.motivo, 'el motivo', { max: 200 }) }), null)
      },
    },
  ]
}

/** Lista completa para el catálogo del agente (nombres y esquemas); la ejecución usa `agendaToolsFor`. */
export const AGENDA_TOOLS: ToolDefinition[] = [blocked('agendar_cita'), blocked('reprogramar_cita'), blocked('cancelar_cita')]

/* ---------- Lo que pasó en la ejecución (para verify y para registrar acciones) ---------- */

export const bookedIn = (memory: RunMemory): BookingResult[] => memory.results<BookingResult>('agendar_cita').filter((r) => r && typeof r.citaId === 'string')
export const changesIn = (memory: RunMemory): AgendaChange[] => [...memory.results<AgendaChange>('reprogramar_cita'), ...memory.results<AgendaChange>('cancelar_cita')]
export const slotsIn = (memory: RunMemory): AvailableSlot[] =>
  memory.results<Partial<AvailabilityResult>>('disponibilidad').flatMap((r) => (Array.isArray(r?.huecos) ? r.huecos : []))
