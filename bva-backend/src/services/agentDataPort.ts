import { Op } from 'sequelize'
import { catalogTerms, findAgent, rankCatalog, type AgentDataPort, type CatalogItem, type ClientHealth, type CountSummary } from 'bva-agents'
import {
  Agent, AgentLicense, AgentRun, Appointment, Booking, Customer, Dispatch, Driver, Lead, Order, OrderItem, Product,
  Property, Receivable, Service, Staff, Subscription, Tenant, User, Vehicle,
} from '../models/index.js'
import type { Id } from '../models/shared.js'
import { getExchangeRate, getWeather } from './externalData.js'
import { sellableAgentCodes } from './agentCatalog.js'
import { availableSlots } from './availability.js'
import { bookAppointment, cancelAppointment, rescheduleAppointment } from './agendaBooking.js'
import { agendaRules } from '../models/agenda.js'
import { AgentProduct } from '../models/agentCommerce.js'
import { config } from '../config/env.js'

/** Máximo de filas que se suman en memoria por consulta (evita reportes que tumben el servidor). */
const MAX_ROWS = 20_000
const PAID = new Set(['paid', 'shipped', 'delivered'])

/** Candidatos por tipo antes de ordenar por coincidencias. */
const CATALOG_CANDIDATES = 100
const serviceItem = (sv: Service): CatalogItem => ({
  kind: 'service', name: sv.name, description: sv.description ?? null, price: sv.price, currency: sv.currency, detail: `${sv.durationMin} min`,
})
const productItem = (p: Product): CatalogItem => ({
  kind: 'product', name: p.name, description: p.description ?? null, price: p.price, currency: p.currency, detail: `${p.stock} en existencia`,
})
/**
 * Agentes que vende BVA, como su catálogo: activos y vendibles (sin los internos), con el precio de
 * la tienda (`agent_products`, sin IVA) y las ejecuciones incluidas. Los planes no tienen todavía
 * una fuente en el backend: no se listan.
 */
async function bvaAgentOffers(): Promise<CatalogItem[]> {
  const sellable = sellableAgentCodes()
  const rows = await AgentProduct.findAll({ where: { kind: 'agent', isActive: true, code: { [Op.in]: sellable } }, order: [['name', 'ASC']] })
  const tax = config.payments.taxRate
  return rows.map((p) => ({
    kind: 'service',
    name: p.name,
    description: findAgent(p.code)?.description ?? null,
    price: p.price,
    currency: p.currency,
    detail: `Licencia mensual de un agente de IA, más IVA (${tax} %). Incluye ${p.includedRuns} ejecuciones al mes`,
  }))
}

/** Escapa la barra invertida, % y _ del texto del usuario: en LIKE son comodines. */
export const likeTerm = (query: string) => `%${query.replace(/[\\%_]/g, '\\$&')}%`
const cents = (value: string | number | null | undefined) => Math.round(Number(value ?? 0) * 100)
const money = (value: number) => (value / 100).toFixed(2)
const countBy = <T>(rows: T[], key: (row: T) => string) =>
  rows.reduce<Record<string, number>>((acc, row) => {
    const k = key(row)
    acc[k] = (acc[k] ?? 0) + 1
    return acc
  }, {})
const between = (from: Date, to: Date) => ({ [Op.gte]: from, [Op.lt]: to })
const DAY_MS = 86_400_000
const isoDay = (date: Date) => date.toISOString().slice(0, 10)
const dayNumber = (day: string) => Math.floor(new Date(`${day}T00:00:00.000Z`).getTime() / DAY_MS)
const OPEN_LEAD = ['new', 'contacted', 'qualified']

export type AgentDataPortOptions = {
  /** true solo para la empresa de BVA: habilita el resumen de clientes (cifras agregadas). */
  platform?: boolean
  /**
   * true solo para la empresa de BVA: su catálogo suma los agentes que vende (agent_products, el
   * mismo precio que muestra la tienda). Aparte de `platform` para que el bot de WhatsApp de BVA
   * vea el catálogo sin habilitar el resumen de clientes.
   */
  platformCatalog?: boolean
  /** Zona de la empresa, para calcular "hoy" en cobros. */
  timezone?: string
}

/**
 * Datos que pueden consultar los agentes, SIEMPRE filtrados por la empresa de la ejecución.
 * Devuelve solo los campos necesarios: nada de hashes, notas internas ni datos de otras empresas.
 */
export function createAgentDataPort(
  tenantId: Id,
  { platform = false, platformCatalog = platform, timezone = 'America/Costa_Rica' }: AgentDataPortOptions = {},
): AgentDataPort {
  return {
    async findCustomers(query, limit) {
      const term = likeTerm(query)
      const rows = await Customer.findAll({
        where: {
          tenantId,
          isActive: true,
          [Op.or]: [{ fullName: { [Op.like]: term } }, { email: { [Op.like]: term } }, { phone: { [Op.like]: term } }],
        },
        attributes: ['id', 'fullName', 'email', 'phone', 'source'],
        limit,
      })
      return rows.map((c) => ({ id: String(c.id), fullName: c.fullName, email: c.email ?? null, phone: c.phone ?? null, source: c.source }))
    },

    async customerAppointments(customerId, from, days) {
      const rows = await Appointment.findAll({
        where: { tenantId, customerId, startsAt: between(from, new Date(from.getTime() + days * 86_400_000)) },
        include: [
          { model: Service, attributes: ['name'], where: { tenantId }, required: false },
          { model: Staff, attributes: ['fullName'], where: { tenantId }, required: false },
        ],
        order: [['startsAt', 'ASC']],
        limit: 20,
      })
      return rows.map((a) => {
        const related = a as unknown as { Service?: { name: string } | null; Staff?: { fullName: string } | null }
        return {
          id: String(a.id),
          startsAt: a.startsAt.toISOString(),
          endsAt: a.endsAt.toISOString(),
          status: a.status,
          service: related.Service?.name ?? null,
          staff: related.Staff?.fullName ?? null,
        }
      })
    },

    /**
     * Busca por palabras (no la frase completa) y ordena por cuántas coinciden en nombre y
     * descripción. Si ninguna coincide o no hay consulta, devuelve los primeros activos: así una
     * lista vacía significa que la empresa no tiene catálogo.
     */
    async searchCatalog(query, limit) {
      const find = async (terms: string[], max: number) => {
        const text = terms.length
          ? { [Op.or]: terms.flatMap((t) => [{ name: { [Op.like]: likeTerm(t) } }, { description: { [Op.like]: likeTerm(t) } }]) }
          : {}
        const [services, products] = await Promise.all([
          Service.findAll({ where: { tenantId, isActive: true, ...text }, limit: max, order: [['name', 'ASC']] }),
          Product.findAll({ where: { tenantId, isActive: true, ...text }, limit: max, order: [['name', 'ASC']] }),
        ])
        return [...services.map(serviceItem), ...products.map(productItem)]
      }
      // BVA: los agentes que vende, filtrados en memoria (son pocos).
      const offers = platformCatalog ? await bvaAgentOffers() : []
      const terms = catalogTerms(query)
      if (terms.length) {
        const ranked = rankCatalog([...(await find(terms, CATALOG_CANDIDATES)), ...offers], terms)
        if (ranked.length) return ranked.slice(0, limit)
      }
      return [...(await find([], limit)), ...offers].slice(0, limit)
    },

    availableSlots(serviceName, fromUtc, toUtc, staffName, preference) {
      return availableSlots(tenantId, timezone, serviceName, fromUtc, toUtc, staffName, new Date(), preference ?? null)
    },
    bookAppointment: (booking) => bookAppointment(tenantId, timezone, booking),
    rescheduleAppointment: (change) => rescheduleAppointment(tenantId, timezone, change),
    cancelAppointment: (change) => cancelAppointment(tenantId, timezone, change),
    async salesSummary(from, to) {
      const rows = await Order.findAll({
        where: { tenantId, createdAt: between(from, to) },
        attributes: ['status', 'paymentMethod', 'subtotal', 'tax', 'total'],
        limit: MAX_ROWS + 1,
      })
      const used = rows.slice(0, MAX_ROWS)
      const paid = used.filter((o) => PAID.has(o.status))
      return {
        from: from.toISOString(),
        to: to.toISOString(),
        orders: used.length,
        paidSubtotal: money(paid.reduce((sum, o) => sum + cents(o.subtotal), 0)),
        paidTax: money(paid.reduce((sum, o) => sum + cents(o.tax), 0)),
        paidTotal: money(paid.reduce((sum, o) => sum + cents(o.total), 0)),
        byStatus: countBy(used, (o) => o.status),
        byPaymentMethod: countBy(paid, (o) => o.paymentMethod ?? 'sin_indicar'),
        truncated: rows.length > MAX_ROWS,
      }
    },

    async leadFunnel(from, to): Promise<CountSummary> {
      const rows = await Lead.findAll({ where: { tenantId, createdAt: between(from, to) }, attributes: ['status'], limit: MAX_ROWS })
      return { total: rows.length, byStatus: countBy(rows, (l) => l.status) }
    },

    async appointmentStats(from, to): Promise<CountSummary> {
      const rows = await Appointment.findAll({ where: { tenantId, startsAt: between(from, to) }, attributes: ['status', 'approvalUntil'], limit: MAX_ROWS })
      // «por_aprobar»: las que agendó la IA y una persona aún no aprueba (aparte de «scheduled»).
      return { total: rows.length, byStatus: countBy(rows, (a) => (a.status === 'scheduled' && a.approvalUntil ? 'por_aprobar' : a.status)) }
    },

    async listStaff() {
      const rows = await Staff.findAll({ where: { tenantId }, attributes: ['fullName', 'specialty', 'isActive'], limit: 100 })
      return rows.map((st) => ({ fullName: st.fullName, specialty: st.specialty ?? null, isActive: st.isActive }))
    },

    async createLead(lead) {
      // La misma persona que vuelve a escribir (mismo teléfono) no se registra dos veces: se reutiliza
      // el prospecto abierto. El teléfono verificado de WhatsApp llega siempre igual (+código y número).
      if (lead.phone) {
        const open = await Lead.findOne({ where: { tenantId, phone: lead.phone, status: { [Op.in]: OPEN_LEAD } }, attributes: ['id'] })
        if (open) return { id: String(open.id) }
      }
      const created = await Lead.create({
        tenantId,
        fullName: lead.fullName,
        email: lead.email ?? null,
        phone: lead.phone ?? null,
        source: lead.source,
        notes: lead.notes ? `[Agente de atención] ${lead.notes}` : '[Agente de atención]',
      })
      return { id: String(created.id) }
    },

    async agentRunStats(from, to) {
      const rows = await AgentRun.findAll({
        where: { tenantId, executedAt: between(from, to) },
        attributes: ['result'],
        include: [{ model: Agent, as: 'agent', attributes: ['code'] }],
        limit: MAX_ROWS,
      })
      return { total: rows.length, byResult: countBy(rows, (r) => r.result), byAgent: countBy(rows, (r) => r.agent?.code ?? 'desconocido') }
    },

    async appointmentsBetween(from, to) {
      const { changeCutoffHours } = await agendaRules(tenantId)
      const recentSince = Date.now() - changeCutoffHours * 3_600_000
      const rows = await Appointment.findAll({
        where: { tenantId, startsAt: between(from, to) },
        include: [
          { model: Customer, attributes: ['fullName', 'phone'], where: { tenantId } },
          { model: Service, attributes: ['name'], where: { tenantId }, required: false },
          { model: Staff, attributes: ['fullName'], where: { tenantId }, required: false },
        ],
        order: [['startsAt', 'ASC']],
        limit: 200,
      })
      return rows.map((a) => {
        const r = a as unknown as {
          Customer: { fullName: string; phone: string | null }
          Service?: { name: string } | null
          Staff?: { fullName: string } | null
        }
        return {
          id: String(a.id),
          startsAt: a.startsAt.toISOString(),
          endsAt: a.endsAt.toISOString(),
          status: a.status,
          service: r.Service?.name ?? null,
          staff: r.Staff?.fullName ?? null,
          customer: r.Customer.fullName,
          phone: r.Customer.phone ?? null,
          porAprobar: a.status === 'scheduled' && Boolean(a.approvalUntil),
          // El bot la agendó o la movió hace poco: el cliente ya tiene la confirmación en el chat.
          recienAgendada: a.bookedVia === 'whatsapp' && a.updatedAt.getTime() >= recentSince,
        }
      })
    },

    async staleLeads(idleSince, limit) {
      const rows = await Lead.findAll({
        where: { tenantId, status: { [Op.in]: OPEN_LEAD }, updatedAt: { [Op.lt]: idleSince } },
        order: [['estimatedValue', 'DESC'], ['updatedAt', 'ASC']],
        limit,
      })
      const now = Date.now()
      return rows.map((l) => ({
        id: String(l.id),
        fullName: l.fullName,
        status: l.status,
        source: l.source,
        estimatedValue: l.estimatedValue ?? null,
        daysIdle: Math.floor((now - l.updatedAt.getTime()) / DAY_MS),
        notes: l.notes ? l.notes.slice(0, 200) : null,
        hasEmail: Boolean(l.email),
        hasPhone: Boolean(l.phone),
      }))
    },

    async productMovement(from, to) {
      const [products, items] = await Promise.all([
        Product.findAll({ where: { tenantId, isActive: true }, attributes: ['id', 'sku', 'name', 'price', 'stock'], limit: 500 }),
        OrderItem.findAll({
          where: { tenantId },
          attributes: ['productId', 'quantity'],
          include: [{ model: Order, attributes: ['createdAt'], where: { tenantId, status: { [Op.in]: [...PAID] }, createdAt: between(from, to) } }],
          limit: MAX_ROWS,
        }),
      ])
      const sold = new Map<string, { units: number; last: Date | null }>()
      for (const item of items) {
        const createdAt = (item as unknown as { Order: { createdAt: Date } }).Order.createdAt
        const entry = sold.get(String(item.productId)) ?? { units: 0, last: null }
        entry.units += item.quantity
        if (!entry.last || createdAt > entry.last) entry.last = createdAt
        sold.set(String(item.productId), entry)
      }
      return products.map((p) => {
        const entry = sold.get(String(p.id))
        return {
          sku: p.sku, name: p.name, price: p.price, stock: p.stock, unitsSold: entry?.units ?? 0, lastSaleAt: entry?.last?.toISOString() ?? null,
        }
      })
    },

    async occupancy(from, to) {
      const fromDay = isoDay(from)
      const toDay = isoDay(to)
      const [properties, bookings] = await Promise.all([
        Property.findAll({ where: { tenantId, isActive: true }, limit: 200 }),
        Booking.findAll({
          where: { tenantId, status: { [Op.ne]: 'cancelled' }, checkIn: { [Op.lt]: toDay }, checkOut: { [Op.gt]: fromDay } },
          attributes: ['propertyId', 'checkIn', 'checkOut', 'totalAmount'],
          limit: MAX_ROWS,
        }),
      ])
      const nightsAvailable = dayNumber(toDay) - dayNumber(fromDay)
      return properties.map((p) => {
        const own = bookings.filter((b) => String(b.propertyId) === String(p.id))
        // Solo cuentan las noches que caen dentro del rango.
        const nightsBooked = own.reduce(
          (sum, b) => sum + Math.max(0, Math.min(dayNumber(b.checkOut), dayNumber(toDay)) - Math.max(dayNumber(b.checkIn), dayNumber(fromDay))),
          0,
        )
        return {
          name: p.name,
          type: p.type,
          nightsBooked,
          nightsAvailable,
          occupancy: nightsAvailable ? Math.round((Math.min(nightsBooked, nightsAvailable) / nightsAvailable) * 1000) / 10 : 0,
          bookings: own.length,
          revenue: money(own.reduce((sum, b) => sum + cents(b.totalAmount), 0)),
          currency: p.currency,
        }
      })
    },

    async dispatchesBetween(from, to) {
      const rows = await Dispatch.findAll({
        where: { tenantId, scheduledFor: between(from, to) },
        include: [
          { model: Vehicle, attributes: ['plate'], where: { tenantId }, required: false },
          { model: Driver, attributes: ['fullName'], where: { tenantId }, required: false },
        ],
        order: [['scheduledFor', 'ASC']],
        limit: 300,
      })
      return rows.map((d) => {
        const r = d as unknown as { Vehicle?: { plate: string } | null; Driver?: { fullName: string } | null }
        return {
          id: String(d.id),
          reference: d.reference,
          destination: d.destination,
          zone: d.zone ?? null,
          scheduledFor: d.scheduledFor.toISOString(),
          windowEnd: d.windowEnd ? d.windowEnd.toISOString() : null,
          weightKg: d.weightKg ?? null,
          status: d.status,
          vehicle: r.Vehicle?.plate ?? null,
          driver: r.Driver?.fullName ?? null,
        }
      })
    },

    async fleet() {
      const [vehicles, drivers] = await Promise.all([
        Vehicle.findAll({ where: { tenantId, status: { [Op.ne]: 'inactive' } }, limit: 100 }),
        Driver.findAll({ where: { tenantId, status: { [Op.ne]: 'inactive' } }, limit: 100 }),
      ])
      return {
        vehicles: vehicles.map((v) => ({ id: String(v.id), plate: v.plate, name: v.name, capacityKg: v.capacityKg ?? null, status: v.status })),
        drivers: drivers.map((d) => ({ id: String(d.id), fullName: d.fullName, status: d.status, licenseExpiresAt: d.licenseExpiresAt ?? null })),
      }
    },

    async receivables(asOf, dueWithinDays, limit) {
      const today = asOf.toLocaleDateString('en-CA', { timeZone: timezone })
      const until = isoDay(new Date(new Date(`${today}T00:00:00.000Z`).getTime() + dueWithinDays * DAY_MS))
      const rows = await Receivable.findAll({
        where: { tenantId, status: { [Op.in]: ['open', 'partial'] }, dueDate: { [Op.lte]: until } },
        include: [{ model: Customer, attributes: ['fullName', 'email', 'phone'], where: { tenantId } }],
        order: [['dueDate', 'ASC']],
        limit,
      })
      return rows.map((r) => {
        const customer = (r as unknown as { Customer: { fullName: string; email: string | null; phone: string | null } }).Customer
        return {
          id: String(r.id),
          customer: customer.fullName,
          number: r.number,
          issuedAt: r.issuedAt,
          dueDate: r.dueDate,
          balance: money(cents(r.amount) - cents(r.paidAmount)),
          currency: r.currency,
          daysOverdue: dayNumber(today) - dayNumber(r.dueDate),
          hasPhone: Boolean(customer.phone),
          hasEmail: Boolean(customer.email),
        }
      })
    },

    async overdueTotals(asOf) {
      // Todas las cuentas vencidas (no solo las que entran en la lista del agente), sumadas en centavos.
      const today = asOf.toLocaleDateString('en-CA', { timeZone: timezone })
      const rows = await Receivable.findAll({
        where: { tenantId, status: { [Op.in]: ['open', 'partial'] }, dueDate: { [Op.lt]: today } },
        attributes: ['amount', 'paidAmount', 'currency'],
        limit: MAX_ROWS,
      })
      const byCurrency = new Map<string, { cents: number; accounts: number }>()
      for (const r of rows) {
        const entry = byCurrency.get(r.currency) ?? { cents: 0, accounts: 0 }
        entry.cents += cents(r.amount) - cents(r.paidAmount)
        entry.accounts += 1
        byCurrency.set(r.currency, entry)
      }
      return [...byCurrency.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([currency, { cents: total, accounts }]) => ({ currency, balance: money(total), accounts }))
    },

    exchangeRate: () => getExchangeRate(),

    weather: (place, days) => getWeather(place, days),

    async clientsHealth(from, to) {
      // Defensa en profundidad: el controlador ya lo impide, pero el puerto tampoco lo entrega.
      if (!platform) throw new Error('El resumen de clientes solo está disponible para BVA')
      const now = new Date()
      const today = dayNumber(isoDay(now))
      const tenants = await Tenant.findAll({ where: { id: { [Op.ne]: tenantId } }, order: [['name', 'ASC']], limit: 200 })
      const health: ClientHealth[] = []
      for (const t of tenants) {
        const [subscription, users, licenses, runs] = await Promise.all([
          Subscription.findOne({ where: { tenantId: t.id }, order: [['currentPeriodEnd', 'DESC']] }),
          User.count({ where: { tenantId: t.id, status: 'active' } }),
          AgentLicense.count({ where: { tenantId: t.id, ...AgentLicense.activeAt(now) } }),
          AgentRun.findAll({ where: { tenantId: t.id, executedAt: between(from, to) }, attributes: ['result', 'executedAt'], limit: MAX_ROWS }),
        ])
        const last = runs.reduce<Date | null>((max, r) => (!max || r.executedAt > max ? r.executedAt : max), null)
        health.push({
          tenant: t.name,
          status: t.status,
          industry: t.industry,
          plan: subscription?.plan ?? null,
          subscriptionStatus: subscription?.status ?? null,
          periodEnd: subscription?.currentPeriodEnd ?? null,
          daysToRenewal: subscription ? dayNumber(subscription.currentPeriodEnd) - today : null,
          users,
          licenses,
          runs: runs.length,
          errors: runs.filter((r) => r.result === 'error').length,
          lastRunAt: last?.toISOString() ?? null,
        })
      }
      return health
    },
  }
}
