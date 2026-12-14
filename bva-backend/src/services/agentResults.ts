import { Op } from 'sequelize'
import { AgentFollowUp, Appointment, Customer, Tenant } from '../models/index.js'
import { dayBounds, todayIn } from '../utils/tenantData.js'
import { reminderDue } from './agentFollowUps.js'
import { INSIGHTS, payrollPending, restockPending } from './agentInsights.js'

/*
 * El resultado del mes de un agente, en cifras que entiende el dueño (₡ recuperados, citas
 * confirmadas…) y lo que le toca a una persona («Pendiente de usted»). Sale de los seguimientos.
 */

export type Metric = { key: string; value: number; currency?: string }
export type PendingItem = {
  id: string
  kind: 'remind' | 'confirm' | 'restock' | 'payroll'
  customerName: string
  attempts: number
  lastSentAt: Date
  /** Cita: cuándo es. Cobro: no aplica. */
  at: Date | null
  phone: string | null
  /** Inventario: días de existencias que quedan (en `attempts`, las unidades sugeridas). */
  daysLeft?: number
  /** RR. HH.: aguinaldo estimado (null sin salario) y días de vacaciones ganados. */
  amount?: number | null
  days?: number
}

/** Agentes con resultado medible (los demás muestran su trabajo automático y su historial). */
export const RESULT_AGENTS = ['cobros', 'citas', 'ventas', ...Object.keys(INSIGHTS)] as const

const DAY_MS = 86_400_000

async function monthOf(tenantId: string, now: Date): Promise<{ start: Date; timezone: string }> {
  const tenant = await Tenant.findByPk(tenantId, { attributes: ['timezone'] })
  const timezone = tenant?.timezone ?? 'America/Costa_Rica'
  return { start: dayBounds(`${todayIn(timezone, now).slice(0, 8)}01`, timezone).start, timezone }
}

const count = (tenantId: string, agentCode: string, where: Record<string, unknown>) => AgentFollowUp.count({ where: { tenantId, agentCode, ...where } })

async function recoveredByCurrency(tenantId: string, since: Date): Promise<Metric[]> {
  const rows = await AgentFollowUp.findAll({ where: { tenantId, agentCode: 'cobros', valueAt: { [Op.gte]: since } }, attributes: ['value', 'currency'] })
  const totals = new Map<string, number>()
  for (const r of rows) totals.set(r.currency ?? 'CRC', (totals.get(r.currency ?? 'CRC') ?? 0) + Number(r.value ?? 0))
  if (!totals.size) return [{ key: 'recovered', value: 0, currency: 'CRC' }]
  return [...totals].map(([currency, value]) => ({ key: 'recovered', value: Math.round(value * 100) / 100, currency }))
}

export async function agentMetrics(tenantId: string, code: string, now = new Date()): Promise<Metric[]> {
  const { start: since, timezone } = await monthOf(tenantId, now)
  const inMonth = { [Op.gte]: since }
  const insight = INSIGHTS[code]
  if (insight) return insight({ tenantId, timezone, now, monthStart: since })
  if (code === 'cobros') {
    return [
      ...(await recoveredByCurrency(tenantId, since)),
      { key: 'paid', value: await count(tenantId, code, { status: 'won', resolvedAt: inMonth }) },
      { key: 'reminded', value: await count(tenantId, code, { lastSentAt: inMonth }) },
      { key: 'waiting', value: await count(tenantId, code, { status: 'waiting' }) },
    ]
  }
  if (code === 'citas') {
    return [
      { key: 'confirmed', value: await count(tenantId, code, { status: 'won', resolvedAt: inMonth }) },
      { key: 'cancelledEarly', value: await count(tenantId, code, { status: 'lost', resolvedAt: inMonth }) },
      { key: 'noAnswer', value: await count(tenantId, code, { status: 'expired', resolvedAt: inMonth }) },
      { key: 'sent', value: await count(tenantId, code, { createdAt: inMonth }) },
    ]
  }
  if (code === 'ventas') {
    const won = await AgentFollowUp.findAll({ where: { tenantId, agentCode: code, status: 'won', resolvedAt: inMonth }, attributes: ['value'] })
    return [
      { key: 'advanced', value: won.length },
      { key: 'pipeline', value: won.reduce((sum, r) => sum + Number(r.value ?? 0), 0), currency: 'CRC' },
      { key: 'contacted', value: await count(tenantId, code, { createdAt: inMonth }) },
      { key: 'waiting', value: await count(tenantId, code, { status: 'waiting' }) },
    ]
  }
  return []
}

/** Lo que le toca a una persona: recordatorios de cobro que tocan y citas próximas sin confirmar. */
export async function pendingFor(tenantId: string, code: string, now = new Date()): Promise<PendingItem[]> {
  if (code === 'inventario' || code === 'rrhh') {
    const { start, timezone } = await monthOf(tenantId, now)
    const ctx = { tenantId, timezone, now, monthStart: start }
    return code === 'inventario' ? restockPending(ctx) : payrollPending(ctx)
  }
  if (code === 'cobros') {
    const open = await AgentFollowUp.findAll({ where: { tenantId, agentCode: code, status: 'waiting' }, order: [['lastSentAt', 'ASC']], limit: 200 })
    return open
      .filter((f) => reminderDue(f, now))
      .slice(0, 30)
      .map((f) => ({ id: String(f.id), kind: 'remind', customerName: f.customerName, attempts: f.attempts, lastSentAt: f.lastSentAt, at: null, phone: null }))
  }
  if (code === 'citas') {
    const open = await AgentFollowUp.findAll({ where: { tenantId, agentCode: code, status: 'waiting' }, order: [['lastSentAt', 'ASC']], limit: 200 })
    if (!open.length) return []
    const appointments = await Appointment.findAll({
      where: { tenantId, id: open.map((f) => f.entityId), status: 'scheduled', startsAt: { [Op.gt]: now, [Op.lt]: new Date(now.getTime() + 2 * DAY_MS) } },
      include: [{ model: Customer, attributes: ['phone'] }],
      attributes: ['id', 'startsAt'],
    })
    const byId = new Map(appointments.map((a) => [String(a.id), a]))
    return open
      .filter((f) => byId.has(String(f.entityId)))
      .map((f) => {
        const a = byId.get(String(f.entityId))!
        const phone = (a as unknown as { Customer?: { phone: string | null } }).Customer?.phone ?? null
        return { id: String(f.id), kind: 'confirm' as const, customerName: f.customerName, attempts: f.attempts, lastSentAt: f.lastSentAt, at: a.startsAt, phone }
      })
      .sort((x, y) => x.at!.getTime() - y.at!.getTime())
  }
  return []
}
