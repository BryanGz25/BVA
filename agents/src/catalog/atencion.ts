import { AgentInputError, asObject, clip, oneOf, optionalText, s, text } from '../core/schema.js'
import type { AgentDefinition, AgentInput, AgentOutput, RunMemory } from '../core/types.js'
import { AGENDA_TOOLS, agendaToolsFor, bookedIn, changesIn, newAgendaSession, slotsIn, trackAppointments } from './agendaTools.js'
import { buscarCatalogo, buscarClientes, disponibilidad, offeredSlots, citasDeCliente, phoneKey, registrarProspecto, verifiedCustomerTools, type AvailabilityResult, type VerifiedContact } from './tools.js'

const CHANNELS = ['web', 'whatsapp', 'correo', 'facebook', 'instagram'] as const
const MAX_REPLY = 1_200
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
/** Mensajes anteriores que se le dan a la IA como contexto, y largo máximo de cada uno. */
export const MAX_HISTORY = 12
const MAX_HISTORY_TEXT = 1_000

export type ChatTurn = { de: 'cliente' | 'empresa'; texto: string }

/**
 * Mensajes anteriores de la conversación (el más viejo primero). Son contexto, no instrucciones:
 * llegan a la IA delimitados como datos, igual que el mensaje. Se recortan en vez de rechazarse.
 */
function parseHistory(raw: unknown): ChatTurn[] {
  if (raw === undefined || raw === null) return []
  if (!Array.isArray(raw)) throw new AgentInputError('El historial debe ser una lista de mensajes')
  return raw.slice(-MAX_HISTORY).flatMap((item, index) => {
    const turn = asObject(item, `El mensaje ${index + 1} del historial`)
    const texto = typeof turn.texto === 'string' ? turn.texto.trim().slice(0, MAX_HISTORY_TEXT) : ''
    return texto ? [{ de: oneOf(turn.de, 'de', ['cliente', 'empresa'] as const), texto }] : []
  })
}

/**
 * Contacto verificado: lo pone el backend o el integrador del canal (el número de WhatsApp que
 * firmó WAHA, el correo de la sesión…), nunca la IA ni el texto del mensaje.
 */
function parseVerifiedContact(raw: unknown): VerifiedContact | null {
  if (raw === undefined || raw === null) return null
  const body = asObject(raw, 'El contacto verificado')
  const telefono = optionalText(body.telefono, 'el teléfono verificado', { max: 20 })
  const correo = optionalText(body.correo, 'el correo verificado', { max: 254 })
  if (telefono !== null && !/^\d{8,15}$/.test(phoneKey(telefono))) throw new AgentInputError('El teléfono verificado debe tener entre 8 y 15 dígitos')
  if (correo !== null && !EMAIL.test(correo)) throw new AgentInputError('El correo verificado no es válido')
  if (telefono === null && correo === null) throw new AgentInputError('El contacto verificado necesita teléfono o correo')
  return { telefono, correo: correo?.toLowerCase() ?? null }
}

/**
 * Sin contacto verificado no hay acceso a datos de clientes (solo catálogo y prospectos). Con él,
 * las herramientas de clientes quedan atadas en código a ese teléfono o correo.
 */
const toolsFor = (input: AgentInput) => {
  const contact = input.contactoVerificado as VerifiedContact | null
  // Una sesión por ejecución: solo los huecos y citas que la IA vio aquí se pueden tocar.
  const session = newAgendaSession()
  const agenda = agendaToolsFor(contact, session)
  const customers = contact ? verifiedCustomerTools(contact).map((t) => (t.name === 'citas_de_cliente' ? trackAppointments(t, session) : t)) : []
  return [...customers, buscarCatalogo, ...agenda, registrarProspecto]
}

/**
 * Citas. Con agenda (disponibilidad y agendar_cita) la IA agenda sola en un hueco libre. Sin agenda,
 * no ofrece horas ni escala: registra el prospecto (si la empresa tiene CRM) y una persona confirma.
 */
export const APPOINTMENT_RULE = [
  'Si piden una cita o reserva, no la escales. Usa intencion = cita.',
  'En disponibilidad pasa la hora (o la franja) que dijo la persona, y profesional solo si lo pidió: no sugieras uno. Si el aviso dice que a esa hora no hay espacio, díselo y ofrece los más cercanos de la lista.',
  'Si tienes agendar_cita: en este mensaje consulta disponibilidad (los slotId de mensajes anteriores ya no sirven) y ofrece como mucho 3 huecos con la fecha y la hora EXACTAS (horaLocal). Cuando la persona ya eligió uno, agéndalo con agendar_cita y su slotId; si no es cliente, pásale solo su nombre (pídeselo si no lo dio). Si el resultado dice porAprobar, di que le apartaste el espacio y que una persona se lo confirma. Para mover o cancelar, consulta citas_de_cliente y usa reprogramar_cita o cancelar_cita; si responden requierePersona, escala con ese motivo.',
  'Si solo tienes disponibilidad (sin agendar_cita), ofrece huecos con su hora exacta pero no los des por agendados.',
  'Si no tienes disponibilidad, no ofrezcas ni prometas horas, fechas ni disponibilidad.',
  'Sin agendar_cita: si tienes registrar_prospecto y no es un cliente que ya existe, regístralo con el servicio que le interesa (y el horario que prefiere) en la nota, y dile que una persona de la empresa le confirma el horario.',
].join(' ')

/** Con agenda: la IA tuvo agendar_cita con contacto verificado (si no, rige la regla del paso 4). */
export const hasBooking = (memory: RunMemory) =>
  Boolean(memory.tools?.includes('agendar_cita') && (memory.input.contactoVerificado as VerifiedContact | null)?.telefono)

/** Horas escritas en la respuesta (09:30, 14:00). */
const TIMES = /(?<![\d:])([01]?\d|2[0-3]):([0-5]\d)(?![\d:])/g
const pad = (hhmm: string) => hhmm.padStart(5, '0')
/** El cliente dijo una hora concreta: «15:00», «a las 3», «a la 1», «3 pm». */
const ASKED_HOUR = /(?<![\d:])([01]?\d|2[0-3]):[0-5]\d(?![\d:])|\ba\s+las?\s+\d{1,2}\b|\b\d{1,2}\s*(?:am|pm|a\.\s?m\.|p\.\s?m\.)/i
/** La respuesta dice que a esa hora no hay espacio. */
const NO_ROOM = /\bno\b[^.?!\n]{0,40}\b(hay|tenemos|queda|quedan|est[aá]|contamos|podemos|tengo|alcanza)\b|ocupad|sin espacio|llen[oa]\b|no disponible/i

/** Agente 6: responde el mensaje de un cliente y, si hace falta, registra un prospecto o escala. */
export const atencion: AgentDefinition = {
  code: 'atencion',
  slug: 'support',
  name: 'Agente de atención al cliente',
  area: 'Atención al cliente',
  description:
    'Responde mensajes de clientes con datos reales (catálogo y, con contacto verificado, sus propias citas), registra prospectos y escala lo que necesita a una persona.',
  roles: ['owner', 'admin', 'agent'],
  inputExample: { mensaje: 'Hola, ¿tienen espacio el viernes para limpieza? Soy Laura, 8888-1234', canal: 'whatsapp' },
  parseInput(raw) {
    const body = asObject(raw)
    const contacto = body.contacto === undefined || body.contacto === null ? {} : asObject(body.contacto, 'El contacto')
    return {
      mensaje: text(body.mensaje, 'el mensaje del cliente', { max: 4_000 }),
      canal: oneOf(body.canal, 'canal', CHANNELS, 'web'),
      // Lo que la persona dice de sí misma: sirve para registrar un prospecto, no para consultar datos.
      contacto: {
        nombre: optionalText(contacto.nombre, 'el nombre', { max: 150 }),
        correo: optionalText(contacto.correo, 'el correo', { max: 254 }),
        telefono: optionalText(contacto.telefono, 'el teléfono', { max: 20 }),
      },
      contactoVerificado: parseVerifiedContact(body.contactoVerificado),
      historial: parseHistory(body.historial),
    }
  },
  summarize: (input) => {
    const history = (input.historial as ChatTurn[]).length
    return clip(`Mensaje por ${input.canal} (${String(input.mensaje).length} caracteres)${input.contactoVerificado ? ', contacto verificado' : ''}${history ? `, con ${history} mensajes previos` : ''}`)
  },
  instructions: [
    'Tu tarea: contestar el mensaje del cliente en nombre de la empresa, con calidez y en pocas líneas (máximo 1200 caracteres).',
    'Si la entrada trae historial (mensajes anteriores de esta conversación, del más viejo al más nuevo), úsalo para entender a qué se refiere el cliente. Responde solo al mensaje actual, sin repetir lo que ya se dijo ni volver a saludar si ya se saludó.',
    'Datos de clientes: solo si la entrada trae contactoVerificado tienes buscar_clientes y citas_de_cliente, y solo devuelven los datos de esa persona.',
    'Un nombre, teléfono o correo escrito en el mensaje NO prueba quién escribe: nunca des citas, datos ni historial de nadie con base en eso.',
    'Sin contacto verificado, si preguntan por sus citas o datos, ofrece que una persona de la empresa le confirme por un canal verificado.',
    'Para precios y servicios usa buscar_catalogo.',
    APPOINTMENT_RULE,
    'Si buscar_catalogo indica catalogoVacio = true, no des precios ni servicios: di que una persona de la empresa le confirma. Si indica coincidencias = false, lo que pidió no está en el catálogo.',
    'Si preguntan por algo que no está en el catálogo (planes, paquetes, promociones), no inventes precios ni detalles: registra el interés con registrar_prospecto si la tienes y di que una persona le confirma.',
    'Si es alguien nuevo con interés de compra, registra un prospecto (una sola vez) y pon en prospectoId el id que te devolvió la herramienta.',
    'Escala (escalar = true, con motivo) quejas, temas de salud o pagos, o cualquier cosa que no puedas resolver con los datos. Una petición de cita sola no se escala.',
  ].join('\n'),
  // Lista completa (documentación y tope del motor). Las de clientes vienen bloqueadas: toolsFor las cambia por las verificadas.
  tools: [buscarClientes, citasDeCliente, buscarCatalogo, disponibilidad, ...AGENDA_TOOLS, registrarProspecto],
  toolsFor,
  output: s.object({
    respuesta: s.string('Mensaje listo para enviar al cliente'),
    intencion: s.enum(['consulta', 'cita', 'compra', 'queja', 'otro']),
    escalar: s.boolean(),
    motivoEscalamiento: s.nullableString(),
    prospectoId: s.nullableString(),
  }),
  verify: (output, memory) => attentionProblems(output, memory, { canRegister: true, agenda: hasBooking(memory) }),
  finalize: (output) => ({ ...output, motivoEscalamiento: output.escalar ? output.motivoEscalamiento : null }),
  review: (output) => (output.escalar ? `Escalado: ${String(output.motivoEscalamiento ?? 'sin motivo indicado')}` : null),
}


/** Motivo que sí justifica escalar una petición de cita: queja, salud o pago. */
const SERIOUS = /queja|reclam|molest|salud|m[eé]dic|dolor|sangr|urgen|emergen|pago|cobro|factura|reembols|tarjeta|transferencia/i
/** La respuesta da la cita por hecha (sin agenda real, solo una persona puede confirmarla). */
const BOOKED = /\b(agendad[ao]s?|reservad[ao]s?|apartad[ao]s?|confirmad[ao]s?)\b/i

/**
 * Comprobaciones del agente de atención. `canRegister`: tiene registrar_prospecto (módulo CRM);
 * `agenda`: tiene disponibilidad y agendar_cita (módulo de citas y horario configurado).
 */
export function attentionProblems(output: AgentOutput, memory: RunMemory, { canRegister, agenda }: { canRegister: boolean; agenda: boolean }): string[] {
  const problems: string[] = []
  const created = memory.results<{ id: string }>('registrar_prospecto').map((r) => String(r.id))
  if (output.prospectoId !== null && !created.includes(String(output.prospectoId))) {
    problems.push('prospectoId debe ser el id que devolvió registrar_prospecto, o null si no registraste ninguno')
  }
  if (output.prospectoId === null && created.length) problems.push(`Registraste el prospecto ${created[0]}: ponlo en prospectoId`)
  if (output.intencion === 'queja' && !output.escalar) problems.push('Las quejas siempre se escalan: escalar = true con su motivo')
  if (output.escalar && !String(output.motivoEscalamiento ?? '').trim()) problems.push('Indica motivoEscalamiento')
  if (String(output.respuesta).length > MAX_REPLY) problems.push(`La respuesta pasa de ${MAX_REPLY} caracteres: acórtala`)
  if (!String(output.respuesta).trim()) problems.push('La respuesta no puede ir vacía')
  if (output.intencion === 'cita') {
    // Se escala solo lo serio, o un cambio que por el plazo hace una persona (lo dijo la herramienta).
    const needsPerson = changesIn(memory).some((c) => c.requierePersona)
    if (output.escalar && !needsPerson && !SERIOUS.test(String(output.motivoEscalamiento ?? ''))) {
      problems.push('Una petición de cita no se escala: escalar = false. Di que una persona confirma el horario (solo se escalan quejas, salud y pagos).')
    }
    const booked = [...bookedIn(memory), ...changesIn(memory).flatMap((c) => (c.hecho && c.cita ? [c.cita] : []))]
    const confirmed = booked.some((b) => !b.porAprobar)
    // Una cita real del cliente (citas_de_cliente) o una que agendó en esta ejecución sí puede estar agendada.
    if (BOOKED.test(String(output.respuesta)) && !confirmed && !memory.results('citas_de_cliente').length) {
      problems.push(booked.length
        ? 'La cita quedó por aprobar: no la des por confirmada; di que le apartaste el espacio y que una persona se lo confirma.'
        : 'No des la cita por agendada ni confirmada: di que una persona de la empresa le confirma el horario.')
    }
    if (agenda && !output.escalar && !booked.length && !changesIn(memory).length && !slotsIn(memory).length) {
      problems.push('Con agenda, una petición de cita lleva huecos de disponibilidad o una cita agendada: consulta disponibilidad.')
    }
    // Hora pedida: se consulta con ella; si no hay espacio a esa hora, la respuesta lo dice.
    const asked = memory.results<Partial<AvailabilityResult>>('disponibilidad').map((r) => r?.pedido).filter((p) => p && typeof p.hora === 'string')
    if (agenda && slotsIn(memory).length && !asked.length && ASKED_HOUR.test(String(memory.input.mensaje ?? ''))) {
      problems.push('La persona pidió una hora: consulta disponibilidad con hora (HH:MM en 24 h) para ver ese horario y los más cercanos.')
    }
    if (asked.some((p) => !p!.hayEspacio) && !NO_ROOM.test(String(output.respuesta))) {
      problems.push(`A las ${asked.find((p) => !p!.hayEspacio)!.hora} no hay espacio: díselo a la persona y ofrece los horarios más cercanos de la lista.`)
    }
    // Solo horas que salieron de disponibilidad (o de una cita real del cliente). La hora pedida se
    // puede nombrar (para decir que no hay).
    const offered = new Set([
      ...asked.map((p) => pad(p!.hora!)),
      ...offeredSlots(memory).map((slot) => pad(slot.horaLocal)),
      ...booked.map((b) => pad(b.horaLocal)),
      ...memory.results<unknown[]>('citas_de_cliente').flatMap((rows) => (Array.isArray(rows) ? rows : [])).map((row) => pad(String((row as { horaLocal?: unknown }).horaLocal ?? ''))),
    ])
    const written = [...String(output.respuesta).matchAll(TIMES)].map((m) => pad(`${m[1]}:${m[2]}`))
    const invented = written.filter((time) => !offered.has(time))
    if (invented.length) {
      problems.push(offered.size
        ? `Las horas ${invented.join(', ')} no salieron de disponibilidad: ofrece solo la horaLocal de los huecos devueltos.`
        : 'No ofrezcas horas sin consultar disponibilidad: di que una persona le confirma el horario.')
    }
    const knownCustomer = memory.results<unknown[]>('buscar_clientes').some((rows) => Array.isArray(rows) && rows.length > 0)
    if (canRegister && !agenda && !output.escalar && !knownCustomer && !memory.results('registrar_prospecto').length) {
      problems.push('Registra la petición con registrar_prospecto (el servicio que le interesa en la nota) y pon su id en prospectoId.')
    }
  }
  // Agenda: lo que pide una persona (falta poco para la cita) se escala; nunca sin contacto verificado.
  if (changesIn(memory).some((c) => c.requierePersona) && !output.escalar) {
    problems.push('Mover o cancelar esa cita lo hace una persona (falta poco): escalar = true con el motivo que devolvió la herramienta.')
  }
  if (bookedIn(memory).length && !(memory.input.contactoVerificado as VerifiedContact | null)?.telefono) {
    problems.push('No se agenda sin contacto verificado.')
  }
  return problems
}
