import { callWith, duplicates, listOf, mentionsTime, unknownIds } from '../core/checks.js'
import { asObject, clip, dateOrDefault, oneOf, s } from '../core/schema.js'
import type { AgentDefinition, AppointmentDetail } from '../core/types.js'
import { citasDelDia, disponibilidad } from './tools.js'

const CHANNELS = ['whatsapp', 'correo'] as const

type Message = { citaId: string; cliente: string; telefono: string; mensaje: string }
type NoContact = { citaId: string; cliente: string }
/** Cita como la entrega citas_del_dia: con la fecha y la hora de la empresa. */
type LocalAppointment = AppointmentDetail & { fechaLocal?: string; horaLocal?: string }

const dayAppointments = (memory: Parameters<NonNullable<AgentDefinition['verify']>>[1]) =>
  callWith<LocalAppointment[]>(memory, 'citas_del_dia', (a) => a.fecha === memory.input.fecha)

/**
 * Confirmación de citas: prepara el mensaje para cada cita del día (por defecto, mañana).
 * No envía nada: el envío lo hace n8n o una persona con los mensajes que entrega.
 */
/** Lleva confirmación: agendada, sin aprobación pendiente y no agendada hace poco por el bot. */
const needsConfirmation = (a: AppointmentDetail) => a.status === 'scheduled' && !a.porAprobar && !a.recienAgendada

export const citas: AgentDefinition = {
  code: 'citas',
  slug: 'appointments',
  name: 'Confirmación de citas',
  area: 'Atención al cliente',
  description: 'Prepara el mensaje de confirmación de cada cita del día y señala a quién hay que llamar.',
  roles: ['owner', 'admin', 'agent'],
  inputExample: { fecha: '2026-11-25', canal: 'whatsapp' },
  parseInput(raw, clock) {
    const body = asObject(raw)
    return { fecha: dateOrDefault(body.fecha, 'fecha', clock, 1), canal: oneOf(body.canal, 'canal', CHANNELS, 'whatsapp') }
  },
  summarize: (input) => clip(`Citas del ${input.fecha} por ${input.canal}`),
  instructions: [
    'Tu tarea: consultar citas_del_dia con la fecha de la entrada y preparar un mensaje de confirmación por cada cita en estado scheduled.',
    'Cada mensaje: saludo con el nombre, servicio, día y la hora de horaLocal (hora de la empresa; startsAt está en UTC, no lo uses para la hora), profesional si lo hay, y pedir que responda SÍ para confirmar o escriba para reprogramar. Máximo 3 líneas.',
    'Las citas scheduled sin teléfono van en sinContacto. Las canceladas, confirmadas o completadas no llevan mensaje.',
    'Las citas con porAprobar = true (esperan aprobación) o recienAgendada = true (el cliente ya recibió la confirmación en el chat) no llevan mensaje ni van en sinContacto.',
    'Si tienes disponibilidad, consúltala como mucho una vez (el servicio más agendado de la fecha, desde y hasta = la fecha, hora y franja en null) y di en el resumen cuántos horarios libres quedan ese día: usa horariosLibres, no el largo de la lista de huecos (la lista es solo una muestra). No la uses en los mensajes.',
  ].join('\n'),
  tools: [citasDelDia, disponibilidad],
  requiredTools: ['citas_del_dia'],
  output: s.object({
    mensajes: s.array(s.object({ citaId: s.string(), cliente: s.string(), telefono: s.string(), mensaje: s.string() })),
    sinContacto: s.array(s.object({ citaId: s.string(), cliente: s.string() })),
    resumen: s.string(),
  }),
  verify(output, memory) {
    const data = dayAppointments(memory)
    if (!data) return [`Consulta citas_del_dia con la fecha ${memory.input.fecha}`]
    const pending = data.filter(needsConfirmation)
    const messages = output.mensajes as Message[]
    const noContact = output.sinContacto as NoContact[]
    const used = [...messages.map((m) => m.citaId), ...noContact.map((n) => n.citaId)]
    const problems: string[] = []
    const invented = unknownIds(used, pending.map((a) => a.id))
    if (invented.length) problems.push(`Estas citas no existen o no están en scheduled: ${listOf(invented)}`)
    const repeated = duplicates(used)
    if (repeated.length) problems.push(`Citas repetidas: ${listOf(repeated)}`)
    const missing = pending.filter((a) => !used.includes(a.id)).map((a) => a.id)
    if (missing.length) problems.push(`Faltan estas citas: ${listOf(missing)}`)
    const withoutPhone = messages.filter((m) => !pending.find((a) => a.id === m.citaId)?.phone).map((m) => m.citaId)
    if (withoutPhone.length) problems.push(`Estas citas no tienen teléfono, van en sinContacto: ${listOf(withoutPhone)}`)
    const wrongTime = messages
      .filter((m) => {
        const appointment = pending.find((a) => a.id === m.citaId)
        return appointment?.horaLocal !== undefined && !mentionsTime(m.mensaje, appointment.horaLocal)
      })
      .map((m) => `${m.citaId} (${pending.find((a) => a.id === m.citaId)?.horaLocal})`)
    if (wrongTime.length) problems.push(`Estos mensajes no dicen la hora local correcta (use horaLocal): ${listOf(wrongTime)}`)
    return problems
  },
  finalize(output, memory) {
    // Nombre y teléfono salen de la base de datos, nunca de lo que escribió la IA.
    const byId = new Map((dayAppointments(memory) ?? []).map((a) => [a.id, a]))
    // En código: nunca una confirmación doble ni de una cita que aún no se aprueba.
    const confirmable = (id: string) => { const a = byId.get(id); return a ? needsConfirmation(a) : true }
    return {
      ...output,
      mensajes: (output.mensajes as Message[]).filter((m) => confirmable(m.citaId)).map((m) => ({ ...m, cliente: byId.get(m.citaId)?.customer ?? m.cliente, telefono: byId.get(m.citaId)?.phone ?? m.telefono })),
      sinContacto: (output.sinContacto as NoContact[]).filter((n) => confirmable(n.citaId)).map((n) => ({ ...n, cliente: byId.get(n.citaId)?.customer ?? n.cliente })),
    }
  },
  review: (output) =>
    (output.sinContacto as unknown[]).length ? 'Hay citas sin teléfono: alguien debe confirmarlas por otro medio' : null,
}
