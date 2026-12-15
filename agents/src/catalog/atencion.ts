import { AgentInputError, asObject, clip, oneOf, optionalText, s, text } from '../core/schema.js'
import type { AgentDefinition, AgentInput, AgentOutput, RunMemory } from '../core/types.js'
import { buscarCatalogo, buscarClientes, disponibilidad, offeredSlots, citasDeCliente, phoneKey, registrarProspecto, verifiedCustomerTools, type VerifiedContact } from './tools.js'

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
  return contact ? [...verifiedCustomerTools(contact), buscarCatalogo, disponibilidad, registrarProspecto] : [buscarCatalogo, disponibilidad, registrarProspecto]
}

/**
 * Citas: todavía no hay herramientas de agenda, así que la IA no ofrece horas ni disponibilidad y no
 * escala la petición: registra el prospecto (si la empresa tiene CRM) y avisa que una persona confirma.
 */
export const APPOINTMENT_RULE = [
  'Si piden una cita o reserva, no la escales. Usa intencion = cita.',
  'Si tienes disponibilidad, consúltala y ofrece como mucho 3 huecos con la fecha y la hora EXACTAS que devolvió (horaLocal); no menciones otras horas. Si no la tienes, no ofrezcas ni prometas horas, fechas ni disponibilidad.',
  'Aún no puedes agendar: si tienes registrar_prospecto y no es un cliente que ya existe, regístralo con el servicio que le interesa (y el horario que prefiere) en la nota, y dile que una persona de la empresa le confirma el horario.',
].join(' ')

/** Horas escritas en la respuesta (09:30, 14:00). */
const TIMES = /(?<![\d:])([01]?\d|2[0-3]):([0-5]\d)(?![\d:])/g
const pad = (hhmm: string) => hhmm.padStart(5, '0')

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
  tools: [buscarClientes, citasDeCliente, buscarCatalogo, disponibilidad, registrarProspecto],
  toolsFor,
  output: s.object({
    respuesta: s.string('Mensaje listo para enviar al cliente'),
    intencion: s.enum(['consulta', 'cita', 'compra', 'queja', 'otro']),
    escalar: s.boolean(),
    motivoEscalamiento: s.nullableString(),
    prospectoId: s.nullableString(),
  }),
  verify: (output, memory) => attentionProblems(output, memory, true),
  finalize: (output) => ({ ...output, motivoEscalamiento: output.escalar ? output.motivoEscalamiento : null }),
  review: (output) => (output.escalar ? `Escalado: ${String(output.motivoEscalamiento ?? 'sin motivo indicado')}` : null),
}


/** Motivo que sí justifica escalar una petición de cita: queja, salud o pago. */
const SERIOUS = /queja|reclam|molest|salud|m[eé]dic|dolor|sangr|urgen|emergen|pago|cobro|factura|reembols|tarjeta|transferencia/i
/** La respuesta da la cita por hecha (sin agenda real, solo una persona puede confirmarla). */
const BOOKED = /\b(agendad[ao]s?|reservad[ao]s?|apartad[ao]s?|confirmad[ao]s?)\b/i

/** Comprobaciones del agente de atención. `canRegister`: tiene registrar_prospecto (módulo CRM). */
export function attentionProblems(output: AgentOutput, memory: RunMemory, canRegister: boolean): string[] {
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
    if (output.escalar && !SERIOUS.test(String(output.motivoEscalamiento ?? ''))) {
      problems.push('Una petición de cita no se escala: escalar = false. Di que una persona confirma el horario (solo se escalan quejas, salud y pagos).')
    }
    // Una cita real del cliente (citas_de_cliente) sí puede estar confirmada.
    if (BOOKED.test(String(output.respuesta)) && !memory.results('citas_de_cliente').length) {
      problems.push('No des la cita por agendada ni confirmada: di que una persona de la empresa le confirma el horario.')
    }
    // Solo horas que salieron de disponibilidad (o de una cita real del cliente).
    const offered = new Set([
      ...offeredSlots(memory).map((slot) => pad(slot.horaLocal)),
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
    if (canRegister && !output.escalar && !knownCustomer && !memory.results('registrar_prospecto').length) {
      problems.push('Registra la petición con registrar_prospecto (el servicio que le interesa en la nota) y pon su id en prospectoId.')
    }
  }
  return problems
}
