import { asObject, clip, oneOf, optionalText, s, text } from '../core/schema.js'
import type { AgentDefinition } from '../core/types.js'
import { buscarCatalogo, buscarClientes, citasDeCliente, registrarProspecto } from './tools.js'

const CHANNELS = ['web', 'whatsapp', 'correo', 'facebook', 'instagram'] as const

/** Agente 6: responde el mensaje de un cliente y, si hace falta, registra un prospecto o escala. */
export const atencion: AgentDefinition = {
  code: 'atencion',
  slug: 'support',
  name: 'Agente de atención al cliente',
  area: 'Atención al cliente',
  description: 'Responde mensajes de clientes con datos reales (catálogo y citas), registra prospectos y escala lo que necesita a una persona.',
  roles: ['owner', 'admin', 'agent'],
  inputExample: { mensaje: 'Hola, ¿tienen espacio el viernes para limpieza? Soy Laura, 8888-1234', canal: 'whatsapp' },
  parseInput(raw) {
    const body = asObject(raw)
    const contacto = body.contacto === undefined || body.contacto === null ? {} : asObject(body.contacto, 'El contacto')
    return {
      mensaje: text(body.mensaje, 'el mensaje del cliente', { max: 4_000 }),
      canal: oneOf(body.canal, 'canal', CHANNELS, 'web'),
      contacto: {
        nombre: optionalText(contacto.nombre, 'el nombre', { max: 150 }),
        correo: optionalText(contacto.correo, 'el correo', { max: 254 }),
        telefono: optionalText(contacto.telefono, 'el teléfono', { max: 20 }),
      },
    }
  },
  summarize: (input) => clip(`Mensaje por ${input.canal} (${String(input.mensaje).length} caracteres)`),
  instructions: [
    'Tu tarea: contestar el mensaje del cliente en nombre de la empresa, con calidez y en pocas líneas.',
    'Si el cliente da nombre, correo o teléfono, búscalo con buscar_clientes; si es cliente y pregunta por citas, usa citas_de_cliente.',
    'Para precios o servicios usa buscar_catalogo. No confirmes citas ni reservas: ofrece que una persona lo confirme.',
    'Si es alguien nuevo con interés de compra, registra un prospecto (una sola vez) y pon su id en prospectoId.',
    'Escala (escalar = true) quejas, temas de salud o pagos, o cualquier cosa que no puedas resolver con los datos.',
  ].join('\n'),
  tools: [buscarClientes, citasDeCliente, buscarCatalogo, registrarProspecto],
  output: s.object({
    respuesta: s.string('Mensaje listo para enviar al cliente'),
    intencion: s.enum(['consulta', 'cita', 'compra', 'queja', 'otro']),
    escalar: s.boolean(),
    motivoEscalamiento: s.nullableString(),
    prospectoId: s.nullableString(),
  }),
  review: (output) => (output.escalar ? `Escalado: ${String(output.motivoEscalamiento ?? 'sin motivo indicado')}` : null),
}
