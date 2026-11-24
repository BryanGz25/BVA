import { dateRange, integer, oneOf, optionalText, s, text } from '../core/schema.js'
import type { ToolDefinition } from '../core/types.js'

/**
 * Herramientas que comparten los agentes. Todas pasan por el puerto de datos del backend,
 * que filtra por la empresa de la ejecución: la IA no puede pedir datos de otra empresa.
 */

const range = s.object({ desde: s.string('Fecha inicial AAAA-MM-DD'), hasta: s.string('Fecha final AAAA-MM-DD (inclusive)') })

export const buscarClientes: ToolDefinition = {
  name: 'buscar_clientes',
  description: 'Busca clientes de la empresa por nombre, correo o teléfono. Devuelve como máximo 5.',
  parameters: s.object({ consulta: s.string('Nombre, correo o teléfono') }),
  execute: (args, ctx) => ctx.data.findCustomers(text(args.consulta, 'la consulta', { max: 120, min: 2 }), 5),
}

export const citasDeCliente: ToolDefinition = {
  name: 'citas_de_cliente',
  description: 'Lista las próximas citas de un cliente (id obtenido con buscar_clientes).',
  parameters: s.object({ clienteId: s.string('Id del cliente'), dias: s.integer('Días hacia adelante (1 a 90)') }, ['dias']),
  execute: (args, ctx) =>
    ctx.data.customerAppointments(text(args.clienteId, 'el id del cliente', { max: 20 }), ctx.now, integer(args.dias, 'dias', 1, 90, 30)),
}

export const buscarCatalogo: ToolDefinition = {
  name: 'buscar_catalogo',
  description: 'Busca productos y servicios de la empresa con precio. Sin consulta devuelve los primeros del catálogo.',
  parameters: s.object({ consulta: s.nullableString('Palabra clave o null para ver el catálogo') }, ['consulta']),
  execute: (args, ctx) => ctx.data.searchCatalog(optionalText(args.consulta, 'la consulta', { max: 120 }), 15),
}

export const resumenVentas: ToolDefinition = {
  name: 'resumen_ventas',
  description: 'Totales de pedidos de la empresa en un rango de fechas: ingresos, impuestos, pedidos por estado y por método de pago.',
  parameters: range,
  execute: (args, ctx) => {
    const { from, to } = dateRange(args.desde, args.hasta)
    return ctx.data.salesSummary(from, to)
  },
}

export const embudoProspectos: ToolDefinition = {
  name: 'embudo_prospectos',
  description: 'Cantidad de prospectos creados en el rango, por estado (new, contacted, qualified, won, lost).',
  parameters: range,
  execute: (args, ctx) => {
    const { from, to } = dateRange(args.desde, args.hasta)
    return ctx.data.leadFunnel(from, to)
  },
}

export const resumenCitas: ToolDefinition = {
  name: 'resumen_citas',
  description: 'Cantidad de citas en el rango, por estado (scheduled, confirmed, completed, cancelled, no_show).',
  parameters: range,
  execute: (args, ctx) => {
    const { from, to } = dateRange(args.desde, args.hasta)
    return ctx.data.appointmentStats(from, to)
  },
}

export const listarPersonal: ToolDefinition = {
  name: 'listar_personal',
  description: 'Lista el personal de la empresa con su especialidad y si está activo.',
  parameters: s.object({}),
  execute: (_args, ctx) => ctx.data.listStaff(),
}

const LEAD_SOURCES = ['web', 'whatsapp', 'facebook', 'instagram', 'referral', 'other'] as const

export const registrarProspecto: ToolDefinition = {
  name: 'registrar_prospecto',
  description:
    'Registra a un posible cliente nuevo en el CRM. Úsala solo una vez y solo si la persona mostró interés de compra y no existe como cliente.',
  parameters: s.object(
    {
      nombre: s.string('Nombre de la persona'),
      correo: s.nullableString('Correo, si lo dio'),
      telefono: s.nullableString('Teléfono en formato +506...'),
      origen: s.enum([...LEAD_SOURCES], 'Canal por el que llegó'),
      nota: s.nullableString('Qué le interesa, en una frase'),
    },
    ['correo', 'telefono', 'nota'],
  ),
  execute: (args, ctx) =>
    ctx.data.createLead({
      fullName: text(args.nombre, 'el nombre', { max: 150 }),
      email: optionalText(args.correo, 'el correo', { max: 254 }),
      phone: optionalText(args.telefono, 'el teléfono', { max: 20 }),
      source: oneOf(args.origen, 'origen', LEAD_SOURCES, 'other'),
      notes: optionalText(args.nota, 'la nota', { max: 500 }),
    }),
}

export const resumenBitacora: ToolDefinition = {
  name: 'resumen_bitacora',
  description: 'Resumen de las ejecuciones de agentes de IA de la empresa en un rango: total, por resultado y por agente.',
  parameters: range,
  execute: (args, ctx) => {
    const { from, to } = dateRange(args.desde, args.hasta)
    return ctx.data.agentRunStats(from, to)
  },
}
