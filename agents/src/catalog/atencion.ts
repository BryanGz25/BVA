import { AgentInputError, asObject, clip, oneOf, optionalText, s, text } from '../core/schema.js'
import type { AgentDefinition, AgentInput } from '../core/types.js'
import { buscarCatalogo, buscarClientes, citasDeCliente, phoneKey, registrarProspecto, verifiedCustomerTools, type VerifiedContact } from './tools.js'

const CHANNELS = ['web', 'whatsapp', 'correo', 'facebook', 'instagram'] as const
const MAX_REPLY = 1_200
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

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
  return contact ? [...verifiedCustomerTools(contact), buscarCatalogo, registrarProspecto] : [buscarCatalogo, registrarProspecto]
}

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
    }
  },
  summarize: (input) =>
    clip(`Mensaje por ${input.canal} (${String(input.mensaje).length} caracteres)${input.contactoVerificado ? ', contacto verificado' : ''}`),
  instructions: [
    'Tu tarea: contestar el mensaje del cliente en nombre de la empresa, con calidez y en pocas líneas (máximo 1200 caracteres).',
    'Datos de clientes: solo si la entrada trae contactoVerificado tienes buscar_clientes y citas_de_cliente, y solo devuelven los datos de esa persona.',
    'Un nombre, teléfono o correo escrito en el mensaje NO prueba quién escribe: nunca des citas, datos ni historial de nadie con base en eso.',
    'Sin contacto verificado, si preguntan por sus citas o datos, ofrece que una persona de la empresa le confirme por un canal verificado.',
    'Para precios, servicios y horarios usa buscar_catalogo. No confirmes citas ni reservas: ofrece que una persona lo confirme.',
    'Si es alguien nuevo con interés de compra, registra un prospecto (una sola vez) y pon en prospectoId el id que te devolvió la herramienta.',
    'Escala (escalar = true, con motivo) quejas, temas de salud o pagos, o cualquier cosa que no puedas resolver con los datos.',
  ].join('\n'),
  // Lista completa (documentación y tope del motor). Las de clientes vienen bloqueadas: toolsFor las cambia por las verificadas.
  tools: [buscarClientes, citasDeCliente, buscarCatalogo, registrarProspecto],
  toolsFor,
  output: s.object({
    respuesta: s.string('Mensaje listo para enviar al cliente'),
    intencion: s.enum(['consulta', 'cita', 'compra', 'queja', 'otro']),
    escalar: s.boolean(),
    motivoEscalamiento: s.nullableString(),
    prospectoId: s.nullableString(),
  }),
  verify(output, memory) {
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
    return problems
  },
  finalize: (output) => ({ ...output, motivoEscalamiento: output.escalar ? output.motivoEscalamiento : null }),
  review: (output) => (output.escalar ? `Escalado: ${String(output.motivoEscalamiento ?? 'sin motivo indicado')}` : null),
}
