import { Op } from 'sequelize'
import type { AgentDataPort, CountSummary } from 'bva-agents'
import { Agent, AgentRun, Appointment, Customer, Lead, Order, Product, Service, Staff } from '../models/index.js'
import type { Id } from '../models/shared.js'

/** Máximo de filas que se suman en memoria por consulta (evita reportes que tumben el servidor). */
const MAX_ROWS = 20_000
const PAID = new Set(['paid', 'shipped', 'delivered'])

/** Escapa los comodines de LIKE para que la búsqueda sea literal. */
const likeTerm = (query: string) => `%${query.replace(/[\\%_]/g, '\\$&')}%`
const cents = (value: string | number | null | undefined) => Math.round(Number(value ?? 0) * 100)
const money = (value: number) => (value / 100).toFixed(2)
const countBy = <T>(rows: T[], key: (row: T) => string) =>
  rows.reduce<Record<string, number>>((acc, row) => {
    const k = key(row)
    acc[k] = (acc[k] ?? 0) + 1
    return acc
  }, {})
const between = (from: Date, to: Date) => ({ [Op.gte]: from, [Op.lt]: to })

/**
 * Datos que pueden consultar los agentes, SIEMPRE filtrados por la empresa de la ejecución.
 * Devuelve solo los campos necesarios: nada de hashes, notas internas ni datos de otras empresas.
 */
export function createAgentDataPort(tenantId: Id): AgentDataPort {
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

    async searchCatalog(query, limit) {
      const text = query ? { [Op.or]: [{ name: { [Op.like]: likeTerm(query) } }, { description: { [Op.like]: likeTerm(query) } }] } : {}
      const [services, products] = await Promise.all([
        Service.findAll({ where: { tenantId, isActive: true, ...text }, limit, order: [['name', 'ASC']] }),
        Product.findAll({ where: { tenantId, isActive: true, ...text }, limit, order: [['name', 'ASC']] }),
      ])
      return [
        ...services.map((sv) => ({
          kind: 'service' as const, name: sv.name, description: sv.description ?? null, price: sv.price, currency: sv.currency, detail: `${sv.durationMin} min`,
        })),
        ...products.map((p) => ({
          kind: 'product' as const, name: p.name, description: p.description ?? null, price: p.price, currency: p.currency, detail: `${p.stock} en existencia`,
        })),
      ].slice(0, limit)
    },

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
      const rows = await Appointment.findAll({ where: { tenantId, startsAt: between(from, to) }, attributes: ['status'], limit: MAX_ROWS })
      return { total: rows.length, byStatus: countBy(rows, (a) => a.status) }
    },

    async listStaff() {
      const rows = await Staff.findAll({ where: { tenantId }, attributes: ['fullName', 'specialty', 'isActive'], limit: 100 })
      return rows.map((st) => ({ fullName: st.fullName, specialty: st.specialty ?? null, isActive: st.isActive }))
    },

    async createLead(lead) {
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
  }
}
