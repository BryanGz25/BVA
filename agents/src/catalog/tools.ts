import { AgentInputError, addLocalDays, dateRange, integer, isoDate, localClock, localDate, localRange, oneOf, optionalText, s, text, zonedMidnight } from '../core/schema.js'
import { DAY_PARTS, type AgentContext, type AvailableSlot, type Availability, type CatalogItem, type CustomerInfo, type DayPart, type RunMemory, type ToolDefinition } from '../core/types.js'
import { CATALOG_EMPTY_NOTICE, CATALOG_NO_MATCH_NOTICE, catalogScore, catalogTerms } from '../core/catalogSearch.js'

/**
 * Herramientas que comparten los agentes. Todas pasan por el puerto de datos del backend,
 * que filtra por la empresa de la ejecución: la IA no puede pedir datos de otra empresa.
 */

const range = s.object({ desde: s.string('Fecha inicial AAAA-MM-DD'), hasta: s.string('Fecha final AAAA-MM-DD (inclusive)') })

/* ---------- Datos de clientes: solo del contacto verificado ---------- */

/** Teléfono o correo que entrega el backend o el canal (nunca el texto del mensaje). */
export type VerifiedContact = { telefono: string | null; correo: string | null }

/** Solo dígitos y sin el código de Costa Rica, para comparar teléfonos escritos de distinta forma. */
export const phoneKey = (value: string | null | undefined): string => {
  const digits = String(value ?? '').replace(/\D/g, '')
  return digits.length === 11 && digits.startsWith('506') ? digits.slice(3) : digits
}

const sameContact = (customer: CustomerInfo, contact: VerifiedContact): boolean =>
  (contact.telefono !== null && phoneKey(customer.phone) !== '' && phoneKey(customer.phone) === phoneKey(contact.telefono)) ||
  (contact.correo !== null && (customer.email ?? '').trim().toLowerCase() === contact.correo.toLowerCase())

/**
 * Clientes cuyo teléfono o correo coincide EXACTAMENTE con el contacto verificado. La búsqueda del
 * puerto es aproximada (LIKE), así que se filtra en código: nunca sale la ficha de otra persona.
 */
export async function verifiedCustomers(ctx: AgentContext, contact: VerifiedContact): Promise<CustomerInfo[]> {
  const queries = new Set<string>()
  const phone = phoneKey(contact.telefono)
  if (phone) {
    queries.add(phone)
    // El puerto busca texto parecido: se prueban las formas usuales de escribir un número de Costa Rica.
    if (phone.length === 8) for (const separator of ['-', ' ']) queries.add(`${phone.slice(0, 4)}${separator}${phone.slice(4)}`)
  }
  if (contact.correo) queries.add(contact.correo)
  const found = new Map<string, CustomerInfo>()
  for (const query of queries) {
    for (const customer of await ctx.data.findCustomers(query, 10)) {
      if (sameContact(customer, contact)) found.set(String(customer.id), customer)
    }
  }
  return [...found.values()].slice(0, 3)
}

/**
 * `buscar_clientes` y `citas_de_cliente` atados a un contacto verificado. La IA no elige a quién
 * consultar: buscar_clientes no recibe parámetros y citas_de_cliente rechaza cualquier id ajeno.
 */
export function verifiedCustomerTools(contact: VerifiedContact): ToolDefinition[] {
  return [
    {
      name: 'buscar_clientes',
      description: 'Devuelve la ficha de la persona que escribe, según el contacto verificado por el canal. No busca a otras personas.',
      parameters: s.object({}),
      execute: (_args, ctx) => verifiedCustomers(ctx, contact),
    },
    {
      name: 'citas_de_cliente',
      description: 'Lista las próximas citas de la persona que escribe (contacto verificado). No consulta citas de otras personas.',
      parameters: s.object({ clienteId: s.nullableString('Id devuelto por buscar_clientes, o null'), dias: s.integer('Días hacia adelante (1 a 90)') }, ['clienteId', 'dias']),
      async execute(args, ctx) {
        const days = integer(args.dias, 'dias', 1, 90, 30)
        const requested = optionalText(args.clienteId, 'el id del cliente', { max: 20 })
        const own = await verifiedCustomers(ctx, contact)
        if (requested !== null && !own.some((c) => String(c.id) === requested)) {
          throw new AgentInputError('Solo puedes consultar las citas de la persona que escribe (contacto verificado)')
        }
        const ids = requested !== null ? [requested] : own.map((c) => String(c.id))
        const lists = await Promise.all(ids.map((id) => ctx.data.customerAppointments(id, ctx.now, days)))
        return withLocalTime(lists.flat(), 'startsAt', ctx.timezone)
      },
    },
  ]
}

const needsVerifiedContact = async (): Promise<never> => {
  throw new AgentInputError('Esta consulta requiere el contacto verificado por el canal; no hay ninguno en esta conversación')
}

/** Versión bloqueada (se usa si no hay contacto verificado): nunca toca datos de clientes. */
export const buscarClientes: ToolDefinition = {
  name: 'buscar_clientes',
  description: 'Ficha de la persona que escribe. Solo disponible con contacto verificado.',
  parameters: s.object({}),
  execute: needsVerifiedContact,
}

/** Versión bloqueada (se usa si no hay contacto verificado): nunca toca datos de clientes. */
export const citasDeCliente: ToolDefinition = {
  name: 'citas_de_cliente',
  description: 'Citas de la persona que escribe. Solo disponible con contacto verificado.',
  parameters: s.object({ dias: s.integer('Días hacia adelante (1 a 90)') }, ['dias']),
  execute: needsVerifiedContact,
}

/* ---------- Agenda: huecos libres (solo con módulo de citas y horario configurado) ---------- */

/** Días que puede abarcar una consulta de disponibilidad. */
export const MAX_AVAILABILITY_DAYS = 14

/** Lo que entrega `disponibilidad` a la IA (todo en hora local de la empresa). */
export type AvailabilityResult = Availability & { desde: string; hasta: string; aviso?: string }

const HOUR = /^([01]?\d|2[0-3]):([0-5]\d)$/

/** Hora preferida «HH:MM» (24 h) o null. Acepta «9:00» y la devuelve como «09:00». */
export function preferredHour(raw: unknown): string | null {
  if (raw === null || raw === undefined || raw === '') return null
  const match = typeof raw === 'string' ? HOUR.exec(raw.trim()) : null
  if (!match) throw new AgentInputError('hora debe ser HH:MM en formato de 24 horas (por ejemplo 15:00) o null')
  return `${match[1]!.padStart(2, '0')}:${match[2]}`
}

/** Franja «mañana», «tarde» o «noche» (sin importar tildes ni mayúsculas) o null. */
export function preferredPart(raw: unknown): DayPart | null {
  if (raw === null || raw === undefined || raw === '') return null
  const key = typeof raw === 'string' ? raw.trim().toLowerCase().replace('manana', 'mañana') : ''
  const found = DAY_PARTS.find((part) => part === key)
  if (!found) throw new AgentInputError('franja debe ser mañana, tarde, noche o null')
  return found
}

/** Franja de una hora local «HH:MM»: mañana antes de las 12:00, tarde hasta las 18:00, noche después. */
export const partOfDay = (hhmm: string): DayPart => (hhmm < '12:00' ? 'mañana' : hhmm < '18:00' ? 'tarde' : 'noche')

/** Qué decirle a la IA según lo que devolvió la agenda. */
function availabilityNotice(result: Availability): string | undefined {
  if (result.servicio === null) return 'No hay un servicio activo con ese nombre: búscalo con buscar_catalogo y usa su nombre exacto.'
  if (result.huecos.length === 0) return 'No hay huecos libres en esas fechas: prueba otras fechas o di que una persona le ofrece opciones.'
  const asked = result.pedido
  if (asked?.hora && !asked.hayEspacio) {
    return `A las ${asked.hora} no hay espacio. Dile eso y ofrécele los horarios más cercanos de la lista (antes y después).`
  }
  if (asked?.franja && !asked.hayEspacio) {
    return `En la ${asked.franja} no hay espacio en esas fechas. Dile eso y ofrécele otros horarios de la lista.`
  }
  return undefined
}

export const disponibilidad: ToolDefinition = {
  name: 'disponibilidad',
  requires: 'agenda',
  description:
    'Huecos libres de un servicio (horario de atención, días cerrados y citas ya agendadas), en hora local de la empresa; cada hueco es un horario distinto. Con hora: ese horario y los más cercanos; con franja: los de esa parte del día; sin ellas: repartidos en el día. Ofrece solo estos huecos, con su fecha y hora exactas.',
  parameters: s.object(
    {
      servicio: s.string('Nombre del servicio, como aparece en buscar_catalogo'),
      desde: s.nullableString('Primer día AAAA-MM-DD (hora local) o null para hoy'),
      hasta: s.nullableString(`Último día AAAA-MM-DD (máximo ${MAX_AVAILABILITY_DAYS} días) o null para una semana`),
      profesional: s.nullableString('Profesional, solo si la persona lo pidió; si no, null'),
      hora: s.nullableString('Hora pedida, HH:MM en 24 h (3 de la tarde = 15:00), o null'),
      franja: s.nullableString('mañana, tarde o noche si la pidió sin hora; si no, null'),
    },
    ['servicio', 'desde', 'hasta', 'profesional', 'hora', 'franja'],
  ),
  async execute(args, ctx): Promise<AvailabilityResult> {
    const service = text(args.servicio, 'el servicio', { max: 120 })
    const staff = optionalText(args.profesional, 'el profesional', { max: 150 })
    const hora = preferredHour(args.hora)
    // La hora manda: con hora, la franja no se usa.
    const franja = hora ? null : preferredPart(args.franja)
    const today = localDate(ctx.now, ctx.timezone)
    const asked = args.desde === null || args.desde === undefined || args.desde === '' ? today : (isoDate(args.desde, 'desde'), String(args.desde))
    // Un día pasado no tiene huecos: se empieza hoy.
    const from = asked < today ? today : asked
    const to = args.hasta === null || args.hasta === undefined || args.hasta === '' ? addLocalDays(from, 6) : (isoDate(args.hasta, 'hasta'), String(args.hasta))
    if (to < from) throw new AgentInputError('hasta debe ser igual o posterior a desde')
    if (to > addLocalDays(from, MAX_AVAILABILITY_DAYS - 1)) throw new AgentInputError(`Consulta como máximo ${MAX_AVAILABILITY_DAYS} días`)
    const start = zonedMidnight(from, ctx.timezone)
    const preference = hora || franja ? { hora, franja } : null
    const result = await ctx.data.availableSlots(service, start < ctx.now ? ctx.now : start, zonedMidnight(addLocalDays(to, 1), ctx.timezone), staff, preference)
    const aviso = availabilityNotice(result)
    return { ...result, desde: from, hasta: to, ...(aviso ? { aviso } : {}) }
  },
}

/** Huecos que devolvió `disponibilidad` en esta ejecución. */
export const offeredSlots = (memory: RunMemory): AvailableSlot[] =>
  memory.results<Partial<AvailabilityResult>>('disponibilidad').flatMap((r) => (Array.isArray(r?.huecos) ? r.huecos : []))

/** Lo que entrega `buscar_catalogo` a la IA. */
export type CatalogResult = { resultados: CatalogItem[]; coincidencias: boolean; catalogoVacio: boolean; aviso?: string }

export const buscarCatalogo: ToolDefinition = {
  name: 'buscar_catalogo',
  description:
    'Busca productos y servicios de la empresa con precio, por palabras clave. Si nada coincide o no hay consulta, devuelve los primeros del catálogo. Avisa si la empresa no tiene catálogo.',
  parameters: s.object({ consulta: s.nullableString('Palabras clave (por ejemplo "limpieza dental") o null para ver el catálogo') }, ['consulta']),
  async execute(args, ctx): Promise<CatalogResult> {
    const query = optionalText(args.consulta, 'la consulta', { max: 120 })
    const items = await ctx.data.searchCatalog(query, 15)
    // Sin coincidencias, la búsqueda devuelve los primeros activos: una lista vacía es un catálogo vacío.
    if (!items.length) return { resultados: [], coincidencias: false, catalogoVacio: true, aviso: CATALOG_EMPTY_NOTICE }
    const terms = catalogTerms(query)
    const matched = terms.length === 0 || items.some((item) => catalogScore(item, terms) > 0)
    return matched
      ? { resultados: items, coincidencias: true, catalogoVacio: false }
      : { resultados: items, coincidencias: false, catalogoVacio: false, aviso: CATALOG_NO_MATCH_NOTICE }
  },
}

/** Productos y servicios que devolvió `buscar_catalogo` en la ejecución (acepta el formato viejo, una lista). */
export function catalogRows(memory: RunMemory): CatalogItem[] {
  return memory.results<unknown>('buscar_catalogo').flatMap((result) => {
    if (Array.isArray(result)) return result as CatalogItem[]
    const rows = (result as Partial<CatalogResult> | null)?.resultados
    return Array.isArray(rows) ? rows : []
  })
}

export const resumenVentas: ToolDefinition = {
  name: 'resumen_ventas',
  description: 'Totales de pedidos de la empresa en un rango de fechas: ingresos, impuestos, pedidos por estado y por método de pago.',
  parameters: range,
  execute: (args, ctx) => {
    const { from, to } = localRange(args.desde, args.hasta, ctx.timezone)
    return ctx.data.salesSummary(from, to)
  },
}

export const embudoProspectos: ToolDefinition = {
  name: 'embudo_prospectos',
  description: 'Cantidad de prospectos creados en el rango, por estado (new, contacted, qualified, won, lost).',
  parameters: range,
  execute: (args, ctx) => {
    const { from, to } = localRange(args.desde, args.hasta, ctx.timezone)
    return ctx.data.leadFunnel(from, to)
  },
}

export const resumenCitas: ToolDefinition = {
  name: 'resumen_citas',
  description: 'Cantidad de citas en el rango, por estado (scheduled, confirmed, completed, cancelled, no_show).',
  parameters: range,
  execute: (args, ctx) => {
    const { from, to } = localRange(args.desde, args.hasta, ctx.timezone)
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
    const { from, to } = localRange(args.desde, args.hasta, ctx.timezone)
    return ctx.data.agentRunStats(from, to)
  },
}

const day = s.object({ fecha: s.string('Fecha AAAA-MM-DD') })
const oneDay = (raw: unknown, timezone: string) => localRange(raw, raw, timezone)

/**
 * Agrega `fechaLocal` y `horaLocal` (zona de la empresa) a cada fila. Las horas de la base están en
 * UTC: así la IA no tiene que restar horas (y equivocarse) al escribir un mensaje.
 */
export const withLocalTime = <T extends Record<string, unknown>>(rows: T[], field: keyof T & string, timezone: string) =>
  rows.map((row) => {
    const value = row[field]
    if (typeof value !== 'string') return row
    const { fecha, hora } = localClock(value, timezone)
    return { ...row, fechaLocal: fecha, horaLocal: hora }
  })

export const citasDelDia: ToolDefinition = {
  name: 'citas_del_dia',
  description:
    'Citas de un día con el nombre y teléfono del cliente, el servicio, el profesional y el estado. horaLocal es la hora de la empresa: úsala en los mensajes (startsAt está en UTC).',
  parameters: day,
  execute: async (args, ctx) => {
    const { from, to } = oneDay(args.fecha, ctx.timezone)
    return withLocalTime(await ctx.data.appointmentsBetween(from, to), 'startsAt', ctx.timezone)
  },
}

export const prospectosEstancados: ToolDefinition = {
  name: 'prospectos_estancados',
  description: 'Prospectos abiertos (new, contacted, qualified) sin movimiento desde hace al menos N días, del más valioso al menos.',
  parameters: s.object({ dias: s.integer('Días sin movimiento (1 a 180)'), limite: s.integer('Cuántos (1 a 30)') }),
  execute: (args, ctx) => {
    const days = integer(args.dias, 'dias', 1, 180)
    return ctx.data.staleLeads(new Date(ctx.now.getTime() - days * 86_400_000), integer(args.limite, 'limite', 1, 30))
  },
}

export const movimientoInventario: ToolDefinition = {
  name: 'movimiento_inventario',
  description: 'Productos activos con existencias, unidades vendidas en el rango y fecha de la última venta.',
  parameters: range,
  execute: (args, ctx) => {
    const { from, to } = localRange(args.desde, args.hasta, ctx.timezone)
    return ctx.data.productMovement(from, to)
  },
}

export const ocupacion: ToolDefinition = {
  name: 'ocupacion',
  description: 'Ocupación por propiedad en el rango: noches reservadas, disponibles, porcentaje, reservas e ingresos.',
  parameters: range,
  execute: (args, ctx) => {
    // Las reservas son días sin hora (entrada y salida): el rango va en días, no en instantes.
    const { from, to } = dateRange(args.desde, args.hasta)
    return ctx.data.occupancy(from, to)
  },
}

export const despachosDelDia: ToolDefinition = {
  name: 'despachos_del_dia',
  description:
    'Despachos programados para un día: destino, zona, peso, ventana horaria, estado, camión y conductor asignados. horaLocal y finVentanaLocal están en hora de la empresa.',
  parameters: day,
  execute: async (args, ctx) => {
    const { from, to } = oneDay(args.fecha, ctx.timezone)
    return withLocalTime(await ctx.data.dispatchesBetween(from, to), 'scheduledFor', ctx.timezone).map((d) => ({
      ...d,
      finVentanaLocal: d.windowEnd ? localClock(d.windowEnd, ctx.timezone).hora : null,
    }))
  },
}

export const flota: ToolDefinition = {
  name: 'flota',
  description: 'Camiones (placa, capacidad, estado) y conductores (estado, vencimiento de licencia) de la empresa.',
  parameters: s.object({}),
  execute: (_args, ctx) => ctx.data.fleet(),
}

export const cuentasPorCobrar: ToolDefinition = {
  name: 'cuentas_por_cobrar',
  description:
    'Cuentas por cobrar abiertas: vencidas y las que vencen en los próximos N días, con saldo y días de atraso (en "cuentas"). "vencidoTotal" trae el saldo vencido por moneda de TODAS las cuentas, aunque la lista se recorte.',
  parameters: s.object({ diasPorVencer: s.integer('Incluir las que vencen en los próximos N días (0 a 30)'), limite: s.integer('Cuántas (1 a 50)') }),
  execute: async (args, ctx) => {
    const [cuentas, vencidoTotal] = await Promise.all([
      ctx.data.receivables(ctx.now, integer(args.diasPorVencer, 'diasPorVencer', 0, 30), integer(args.limite, 'limite', 1, 50)),
      ctx.data.overdueTotals(ctx.now),
    ])
    return { cuentas, vencidoTotal }
  },
}

export const tipoCambio: ToolDefinition = {
  name: 'tipo_cambio',
  description: 'Tipo de cambio de referencia del dólar del Banco Central de Costa Rica (compra y venta de hoy).',
  parameters: s.object({}),
  execute: (_args, ctx) => ctx.data.exchangeRate(),
}

export const clima: ToolDefinition = {
  name: 'clima',
  description: 'Pronóstico diario (lluvia, temperatura) de un lugar de Costa Rica: cantón o ciudad.',
  parameters: s.object({ lugar: s.string('Cantón o ciudad, por ejemplo "Liberia"'), dias: s.integer('Días de pronóstico (1 a 7)') }, ['dias']),
  execute: (args, ctx) => ctx.data.weather(text(args.lugar, 'el lugar', { max: 80, min: 2 }), integer(args.dias, 'dias', 1, 7, 3)),
}

export const estadoClientes: ToolDefinition = {
  name: 'estado_clientes',
  description: 'Empresas clientes de BVA con suscripción, renovación, usuarios, licencias y uso de agentes en el rango. Solo cifras agregadas.',
  parameters: range,
  execute: (args, ctx) => {
    const { from, to } = localRange(args.desde, args.hasta, ctx.timezone)
    return ctx.data.clientsHealth(from, to)
  },
}
