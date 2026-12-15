import { Op, col, fn } from 'sequelize'
import { AGENTS, costUsd, localClock, localDate, phoneKey, zonedMidnight, zonedTime } from 'bva-agents'
import { config } from '../config/env.js'
import { ATTRIBUTION_DAYS, IDLE_LICENSE_DAYS, MINUTES_OF, MINUTES_PER_ACTION } from '../config/agentValue.js'
import {
  Agent, AgentFollowUp, AgentLicense, AgentProduct, AgentRun, AgentRunAction, AgentSchedule, Appointment, AuditLog, Customer, Lead,
  SupplierInvoice, Tenant, WahaMessage, WahaSession,
} from '../models/index.js'
import { VERIFICATION_PREFIX } from '../models/agents.js'
import type { Id } from '../models/shared.js'
import { HttpError } from '../utils/httpError.js'
import { agentsForTenant } from './agentAccess.js'
import { amounts } from './agentCatalog.js'
import { REMINDER_SENT_ACTION } from './agentFollowUps.js'
import { enabledModules, missingFor } from './agentModules.js'
import { modelFor } from './agentService.js'
import { agendaReady } from './availability.js'
import { AUTO_PLANS } from './agentSchedule.js'
import { CATALOG_AGENTS, catalogStatus } from './catalogStatus.js'
import type { Reliability } from './agentReliability.js'

/*
 * Valor que dio cada agente a cada empresa en un mes calendario (zona horaria de la empresa), para
 * justificar la licencia. Solo cuenta lo que se hizo de verdad: acciones ejecutadas, citas sin
 * aprobación pendiente ni rechazada, pagos registrados. El demo no guarda ejecuciones, así que no
 * entra. Todo son conteos, montos e ids: ni texto de chats ni datos de personas.
 *
 * Las consultas son agregadas por grupo de empresas (las de una misma zona horaria): el número de
 * consultas no crece con el número de empresas.
 */

const DAY_MS = 86_400_000
const WINDOW_MS = ATTRIBUTION_DAYS * DAY_MS
/** Dos fechas de un mismo recordatorio (seguimiento y bitácora) a menos de esto son el mismo envío. */
const SAME_SEND_MS = 2 * 60_000
const HUMAN_STATUSES = new Set(['review', 'failed', 'uncertain', 'disabled'])
const WON_ACTIONS = ['crm.lead.update', 'crm.lead.convert']
const REMIND_ACTIONS = [REMINDER_SENT_ACTION, 'agent_follow_up.remind']

/* ───────────── Periodo ───────────── */

export type Period = { month: string; start: Date; end: Date; partial: boolean }

const MONTH = /^(\d{4})-(0[1-9]|1[0-2])$/
const pad = (n: number) => String(n).padStart(2, '0')
function shiftMonth(month: string, by: number): string {
  const [y, m] = month.split('-').map(Number) as [number, number]
  const d = new Date(Date.UTC(y, m - 1 + by, 1))
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`
}
const daysIn = (month: string) => {
  const [y, m] = month.split('-').map(Number) as [number, number]
  return new Date(Date.UTC(y, m, 0)).getUTCDate()
}

/** Mes en curso (AAAA-MM) en la zona horaria dada. */
export const currentMonth = (timezone: string, now = new Date()) => localDate(now, timezone).slice(0, 7)

/**
 * El mes pedido (o el actual) y su comparación. Mes en curso: hasta ahora, contra los mismos días
 * (y hora) del mes anterior. Mes cerrado: completo contra el mes anterior completo.
 */
export function periodsFor(month: string | null | undefined, timezone: string, now = new Date()): { current: Period; previous: Period } {
  const thisMonth = currentMonth(timezone, now)
  const key = month ?? thisMonth
  if (!MONTH.test(key)) throw new HttpError(400, 'Mes no válido: use AAAA-MM')
  if (key > thisMonth) throw new HttpError(400, 'Ese mes todavía no empieza')
  const start = zonedMidnight(`${key}-01`, timezone)
  const partial = key === thisMonth
  const end = partial ? now : zonedMidnight(`${shiftMonth(key, 1)}-01`, timezone)
  const prevKey = shiftMonth(key, -1)
  const prevStart = zonedMidnight(`${prevKey}-01`, timezone)
  let prevEnd = start
  if (partial) {
    const { fecha, hora } = localClock(now.toISOString(), timezone)
    const day = Number(fecha.slice(8, 10))
    // El 31 contra un mes de 30 días: el mes anterior completo.
    if (day <= daysIn(prevKey)) prevEnd = new Date(Math.min(zonedTime(`${prevKey}-${pad(day)}`, hora, timezone).getTime(), start.getTime()))
  }
  return { current: { month: key, start, end, partial }, previous: { month: prevKey, start: prevStart, end: prevEnd, partial } }
}

/* ───────────── Tablero: cifras por empresa y agente ───────────── */

export type ValueMetric = { key: string; value: number; currency?: string; approximate?: true }

class Board {
  private readonly cells = new Map<string, Map<string, Map<string, ValueMetric>>>()

  private metric(tenant: string, code: string, key: string, currency?: string): ValueMetric {
    const byCode = this.cells.get(tenant) ?? new Map<string, Map<string, ValueMetric>>()
    this.cells.set(tenant, byCode)
    const metrics = byCode.get(code) ?? new Map<string, ValueMetric>()
    byCode.set(code, metrics)
    const id = currency ? `${key}|${currency}` : key
    const found = metrics.get(id) ?? { key, value: 0, ...(currency ? { currency } : {}) }
    metrics.set(id, found)
    return found
  }

  add(tenant: string, code: string, key: string, n = 1, currency?: string): void {
    this.metric(tenant, code, key, currency).value += n
  }

  approximate(tenant: string, code: string, key: string, currency?: string): void {
    this.metric(tenant, code, key, currency).approximate = true
  }

  codes(tenant: string): string[] {
    return [...(this.cells.get(tenant)?.keys() ?? [])]
  }

  metrics(tenant: string, code: string): ValueMetric[] {
    // Orden fijo (las consultas corren en paralelo): por clave y moneda.
    return [...(this.cells.get(tenant)?.get(code)?.values() ?? [])]
      .sort((a, b) => a.key.localeCompare(b.key) || (a.currency ?? '').localeCompare(b.currency ?? ''))
      .map((m) => ({ ...m, value: m.currency ? Math.round(m.value * 100) / 100 : m.value }))
  }
}

/** Minutos estimados que ahorró un agente con sus cifras (las de dinero no suman tiempo). */
export function minutesSaved(code: string, metrics: readonly ValueMetric[]): number {
  const table = MINUTES_OF[code] ?? {}
  return metrics.reduce((sum, m) => (m.currency || !table[m.key] ? sum : sum + m.value * MINUTES_PER_ACTION[table[m.key]!]), 0)
}

/* ───────────── Consultas (un grupo de empresas, un periodo) ───────────── */

type Scope = { ids: string[]; timezone: string; currency: Map<string, string>; start: Date; end: Date }
type Ctx = Scope & { board: Board; codeOf: Map<string, string> }

const range = (s: Scope) => ({ [Op.gte]: s.start, [Op.lt]: s.end })
const num = (v: unknown) => Number(v ?? 0) || 0
const meta = (m: unknown): Record<string, unknown> => (m && typeof m === 'object' ? (m as Record<string, unknown>) : {})
const runAgentOf = (row: unknown, ctx: Ctx) => ctx.codeOf.get(String((row as { AgentRun?: { agentId?: unknown } }).AgentRun?.agentId ?? '')) ?? null

/** Ejecuciones por empresa y agente: cómo terminaron (como agentReliability, por empresa). */
async function runsOf(ctx: Ctx): Promise<Map<string, Map<string, Reliability>>> {
  const where = { tenantId: { [Op.in]: ctx.ids }, executedAt: range(ctx) }
  type Row = { tenantId: unknown; agentId: unknown; result: string; reviewKind: string | null; total: unknown }
  const [rows, legacy] = await Promise.all([
    AgentRun.findAll({ attributes: ['tenantId', 'agentId', 'result', 'reviewKind', [fn('COUNT', col('id')), 'total']], where, group: ['tenantId', 'agentId', 'result', 'reviewKind'], raw: true }) as unknown as Promise<Row[]>,
    AgentRun.findAll({
      attributes: ['tenantId', 'agentId', [fn('COUNT', col('id')), 'total']],
      where: { ...where, result: 'revisar', reviewKind: null, reviewReason: { [Op.startsWith]: VERIFICATION_PREFIX } },
      group: ['tenantId', 'agentId'],
      raw: true,
    }) as unknown as Promise<Row[]>,
  ])
  const legacyVerification = new Map(legacy.map((r) => [`${r.tenantId}|${r.agentId}`, num(r.total)]))
  const out = new Map<string, Map<string, Reliability>>()
  for (const row of rows) {
    const code = ctx.codeOf.get(String(row.agentId))
    if (!code) continue
    const byCode = out.get(String(row.tenantId)) ?? new Map<string, Reliability>()
    out.set(String(row.tenantId), byCode)
    const r = byCode.get(code) ?? { total: 0, ok: 0, approval: 0, verification: 0, error: 0 }
    byCode.set(code, r)
    const n = num(row.total)
    r.total += n
    if (row.result === 'ok') r.ok += n
    else if (row.result === 'error') r.error += n
    else if (row.reviewKind === 'verification') r.verification += n
    else if (row.reviewKind === 'approval') r.approval += n
    else {
      // «revisar» sin tipo (antes del 15/12/2026): se deduce del motivo.
      const v = Math.min(n, legacyVerification.get(`${row.tenantId}|${row.agentId}`) ?? 0)
      r.verification += v
      r.approval += n - v
    }
  }
  return out
}

/** Lo que hizo solo el agente (agendar, mover, cancelar, prospecto) y los despachos asignados. */
async function actionsOf(ctx: Ctx): Promise<Array<{ tenant: string; code: string; action: string; itemKey: string; ref: string | null; at: Date }>> {
  const rows = await AgentRunAction.findAll({
    where: {
      tenantId: { [Op.in]: ctx.ids },
      createdAt: range(ctx),
      action: { [Op.in]: ['appointment_booked', 'appointment_moved', 'appointment_cancelled', 'lead_captured', 'assign_dispatches'] },
    },
    attributes: ['tenantId', 'action', 'itemKey', 'ref', 'createdAt'],
    include: [{ model: AgentRun, attributes: ['agentId'], required: true }],
  })
  return rows.flatMap((row) => {
    const code = runAgentOf(row, ctx)
    return code ? [{ tenant: String(row.tenantId), code, action: row.action, itemKey: row.itemKey, ref: row.ref ?? null, at: row.createdAt }] : []
  })
}

type Counted = { tenant: string; kind: 'appointment' | 'lead'; itemKey: string; at: Date }
type ApptRef = { id: unknown; tenantId: unknown; customerId: unknown; approvalUntil: Date | null }

/**
 * Atención y logística a partir de las acciones; las citas «por aprobar» solo cuentan ya aprobadas.
 * Devuelve los chats-día (empresa|teléfono|día local) donde el agente ya ganó minutos con una acción.
 */
async function countActions(ctx: Ctx, actions: Awaited<ReturnType<typeof actionsOf>>): Promise<Set<string>> {
  const apptIds = [...new Set(actions.filter((a) => a.action.startsWith('appointment_')).map((a) => a.itemKey))]
  const appointments = apptIds.length
    ? ((await Appointment.findAll({
      where: { tenantId: { [Op.in]: ctx.ids }, id: { [Op.in]: apptIds } },
      attributes: ['id', 'tenantId', 'customerId', 'approvalUntil'],
      raw: true,
    })) as unknown as ApptRef[])
    : []
  const apptOf = new Map(appointments.map((a) => [`${a.tenantId}|${a.id}`, a]))
  const seen = new Set<string>()
  const counted: Counted[] = []
  for (const a of actions) {
    const key = `${a.tenant}|${a.itemKey}`
    if (a.action === 'appointment_booked') {
      // Pendiente de aprobación, rechazada o vencida: no se hizo. Cada cita cuenta una vez.
      const appt = apptOf.get(key)
      if (!appt || appt.approvalUntil !== null || seen.has(`b|${key}`)) continue
      seen.add(`b|${key}`)
      ctx.board.add(a.tenant, a.code, 'booked')
      counted.push({ tenant: a.tenant, kind: 'appointment', itemKey: a.itemKey, at: a.at })
    } else if (a.action === 'appointment_moved' || a.action === 'appointment_cancelled') {
      ctx.board.add(a.tenant, a.code, a.action === 'appointment_moved' ? 'moved' : 'cancelled')
      counted.push({ tenant: a.tenant, kind: 'appointment', itemKey: a.itemKey, at: a.at })
    } else if (a.action === 'lead_captured') {
      if (seen.has(`l|${key}`)) continue
      seen.add(`l|${key}`)
      ctx.board.add(a.tenant, a.code, 'leadsCaptured')
      counted.push({ tenant: a.tenant, kind: 'lead', itemKey: a.itemKey, at: a.at })
    } else if (a.action === 'assign_dispatches') ctx.board.add(a.tenant, a.code, 'dispatches', Math.max(0, Math.trunc(num(a.ref))))
  }
  return actionChats(ctx, counted, apptOf)
}

/** Chat-día de cada cita o prospecto que ya sumó minutos: por el teléfono del cliente (como las aprobaciones). */
async function actionChats(ctx: Ctx, counted: readonly Counted[], apptOf: Map<string, ApptRef>): Promise<Set<string>> {
  const out = new Set<string>()
  if (!counted.length) return out
  const leadIds = [...new Set(counted.filter((c) => c.kind === 'lead').map((c) => c.itemKey))]
  const leads = leadIds.length
    ? ((await Lead.findAll({ where: { tenantId: { [Op.in]: ctx.ids }, id: { [Op.in]: leadIds } }, attributes: ['id', 'tenantId', 'customerId', 'phone'], raw: true })) as unknown as Array<{ id: unknown; tenantId: unknown; customerId: unknown; phone: string | null }>)
    : []
  const leadOf = new Map(leads.map((l) => [`${l.tenantId}|${l.id}`, l]))
  const customerIds = [...new Set([
    ...counted.filter((c) => c.kind === 'appointment').map((c) => apptOf.get(`${c.tenant}|${c.itemKey}`)?.customerId),
    ...leads.filter((l) => !l.phone).map((l) => l.customerId),
  ].filter((id) => id !== null && id !== undefined).map(String))]
  const customers = customerIds.length
    ? ((await Customer.findAll({ where: { tenantId: { [Op.in]: ctx.ids }, id: { [Op.in]: customerIds } }, attributes: ['id', 'tenantId', 'phone'], raw: true })) as unknown as Array<{ id: unknown; tenantId: unknown; phone: string | null }>)
    : []
  const phoneOf = new Map(customers.map((c) => [`${c.tenantId}|${c.id}`, c.phone]))
  for (const c of counted) {
    const lead = c.kind === 'lead' ? leadOf.get(`${c.tenant}|${c.itemKey}`) : undefined
    const customerId = c.kind === 'appointment' ? apptOf.get(`${c.tenant}|${c.itemKey}`)?.customerId : lead?.customerId
    const phone = lead?.phone || (customerId != null ? phoneOf.get(`${c.tenant}|${customerId}`) : null)
    const key = phoneKey(phone)
    if (key.length >= 7) out.add(`${c.tenant}|${key}|${localDate(c.at, ctx.timezone)}`)
  }
  return out
}

/** Chats-día donde un agente envió un recordatorio o recibió una confirmación (ya suman sus minutos). */
async function followUpChats(ctx: Ctx): Promise<Set<string>> {
  const rows = (await AgentFollowUp.findAll({
    where: { tenantId: { [Op.in]: ctx.ids }, chatId: { [Op.ne]: null }, [Op.or]: [{ createdAt: range(ctx) }, { lastSentAt: range(ctx) }, { resolvedAt: range(ctx) }] },
    attributes: ['tenantId', 'chatId', 'createdAt', 'lastSentAt', 'resolvedAt'],
    raw: true,
  })) as unknown as Array<{ tenantId: unknown; chatId: string; createdAt: Date; lastSentAt: Date; resolvedAt: Date | null }>
  const out = new Set<string>()
  for (const r of rows) {
    const key = phoneKey(r.chatId)
    if (key.length < 7) continue
    for (const at of [r.createdAt, r.lastSentAt, r.resolvedAt]) if (at) out.add(`${r.tenantId}|${key}|${localDate(new Date(at), ctx.timezone)}`)
  }
  return out
}

/**
 * Conversaciones de WhatsApp (chat por día local): sin persona si el bot respondió todo y nadie del
 * equipo escribió; con persona si algo quedó para revisar, falló o el equipo escribió. Van al agente
 * que atendió el WhatsApp de la empresa ese mes (atención o preguntas frecuentes).
 */
async function countConversations(ctx: Ctx, counted: Promise<Set<string>>): Promise<void> {
  const botRuns = (await AgentRun.findAll({
    attributes: ['tenantId', 'agentId', [fn('COUNT', col('id')), 'total']],
    where: { tenantId: { [Op.in]: ctx.ids }, executedAt: range(ctx), trigger: 'whatsapp' },
    group: ['tenantId', 'agentId'],
    raw: true,
  })) as unknown as Array<{ tenantId: unknown; agentId: unknown; total: unknown }>
  const bot = new Map<string, { code: string; total: number }>()
  for (const r of botRuns) {
    const code = ctx.codeOf.get(String(r.agentId))
    if (code !== 'atencion' && code !== 'rag') continue
    const current = bot.get(String(r.tenantId))
    if (!current || num(r.total) > current.total) bot.set(String(r.tenantId), { code, total: num(r.total) })
  }
  if (!bot.size) {
    await counted
    return
  }
  const messages = (await WahaMessage.findAll({
    where: { tenantId: { [Op.in]: [...bot.keys()] }, createdAt: range(ctx) },
    attributes: ['tenantId', 'chatId', 'direction', 'sender', 'status', 'createdAt'],
    raw: true,
  })) as unknown as Array<{ tenantId: unknown; chatId: string; direction: string; sender: string; status: string; createdAt: Date }>
  const [actionDays, followUpDays] = await Promise.all([counted, followUpChats(ctx)])
  const days = new Map<string, { tenant: string; chat: string; day: string; customer: boolean; answered: boolean; human: boolean }>()
  for (const m of messages) {
    const tenant = String(m.tenantId)
    const day = localDate(new Date(m.createdAt), ctx.timezone)
    const key = `${tenant}|${m.chatId}|${day}`
    const d = days.get(key) ?? { tenant, chat: m.chatId, day, customer: false, answered: false, human: false }
    days.set(key, d)
    if (m.direction === 'in') {
      d.customer = true
      if (m.status === 'sent') d.answered = true
      if (HUMAN_STATUSES.has(m.status)) d.human = true
    } else if (m.sender === 'person' || m.sender === 'phone') d.human = true
  }
  for (const d of days.values()) {
    if (!d.customer) continue
    const code = bot.get(d.tenant)!.code
    if (d.human) ctx.board.add(d.tenant, code, 'chatsHuman')
    else if (d.answered) {
      ctx.board.add(d.tenant, code, 'chatsResolved')
      // Sin enlace exacto chat ↔ ejecución: chat por día y el bot que más atendió (aproximado).
      ctx.board.approximate(d.tenant, code, 'chatsResolved')
      // Si en ese chat y día el agente ya ganó minutos (cita, prospecto, recordatorio, confirmación),
      // la conversación no suma otros: ninguna acción cuenta dos veces en el tiempo ahorrado.
      const chatDay = `${d.tenant}|${phoneKey(d.chat)}|${d.day}`
      if (!actionDays.has(chatDay) && !followUpDays.has(chatDay)) ctx.board.add(d.tenant, code, 'chatsResolvedAlone')
    }
  }
}

/**
 * Prospectos que captó el agente y se ganaron en el periodo (cuenta el mes en que se ganan), con su
 * valor estimado. Uno que ya se había ganado antes no vuelve a contar; uno que dejó de estar ganado, tampoco.
 */
async function countLeadsWon(ctx: Ctx): Promise<void> {
  const events = await AuditLog.findAll({
    where: { tenantId: { [Op.in]: ctx.ids }, action: { [Op.in]: WON_ACTIONS }, entityType: 'lead', createdAt: range(ctx) },
    attributes: ['tenantId', 'action', 'entityId', 'metadata'],
  })
  const isWon = (e: AuditLog) => e.action === 'crm.lead.convert' || (meta(e.metadata).to === 'won' && meta(e.metadata).from !== 'won')
  const won = new Set(events.filter(isWon).map((e) => `${e.tenantId}|${e.entityId}`))
  if (!won.size) return
  const leadIds = [...new Set([...won].map((k) => k.split('|')[1]!))]
  const [captured, earlier, leads] = await Promise.all([
    AgentRunAction.findAll({
      where: { tenantId: { [Op.in]: ctx.ids }, action: 'lead_captured', itemKey: { [Op.in]: leadIds } },
      attributes: ['tenantId', 'itemKey'],
      include: [{ model: AgentRun, attributes: ['agentId'], required: true }],
    }),
    AuditLog.findAll({
      where: { tenantId: { [Op.in]: ctx.ids }, action: { [Op.in]: WON_ACTIONS }, entityType: 'lead', entityId: { [Op.in]: leadIds }, createdAt: { [Op.lt]: ctx.start } },
      attributes: ['tenantId', 'action', 'entityId', 'metadata'],
    }),
    Lead.findAll({ where: { tenantId: { [Op.in]: ctx.ids }, id: { [Op.in]: leadIds }, status: 'won' }, attributes: ['id', 'tenantId', 'estimatedValue'] }),
  ])
  const before = new Set(earlier.filter(isWon).map((e) => `${e.tenantId}|${e.entityId}`))
  const valueOf = new Map<string, number>(leads.map((l) => [`${l.tenantId}|${l.id}`, num(l.estimatedValue)]))
  const agentOf = new Map<string, string>()
  for (const c of captured) {
    const code = runAgentOf(c, ctx)
    if (code) agentOf.set(`${c.tenantId}|${c.itemKey}`, code)
  }
  for (const key of won) {
    const code = agentOf.get(key)
    if (!code || before.has(key) || !valueOf.has(key)) continue
    const tenant = key.split('|')[0]!
    ctx.board.add(tenant, code, 'leadsWon')
    ctx.board.add(tenant, code, 'wonValue', valueOf.get(key)!, ctx.currency.get(tenant) ?? 'CRC')
    // Solo se ve el «ganado» marcado desde el panel: lo que se cierra por fuera no queda registrado.
    ctx.board.approximate(tenant, code, 'leadsWon')
    ctx.board.approximate(tenant, code, 'wonValue', ctx.currency.get(tenant) ?? 'CRC')
  }
}

/** Confirmación de citas y ventas, desde sus seguimientos; citas movidas por el bot tras el aviso. */
async function countFollowUps(ctx: Ctx, actions: Awaited<ReturnType<typeof actionsOf>>): Promise<void> {
  const rows = await AgentFollowUp.findAll({
    where: { tenantId: { [Op.in]: ctx.ids }, agentCode: { [Op.in]: ['citas', 'ventas'] }, [Op.or]: [{ resolvedAt: range(ctx) }, { createdAt: range(ctx) }] },
    attributes: ['id', 'tenantId', 'agentCode', 'entityId', 'status', 'value', 'createdAt', 'resolvedAt'],
  })
  const inRange = (d: Date | null | undefined) => !!d && d >= ctx.start && d < ctx.end
  const lost = rows.filter((f) => f.agentCode === 'citas' && f.status === 'lost' && inRange(f.resolvedAt))
  const moved = actions.filter((a) => a.action === 'appointment_moved')
  const [appointments, remindedBeforeMove] = await Promise.all([
    lost.length
      ? Appointment.findAll({ where: { tenantId: { [Op.in]: ctx.ids }, id: { [Op.in]: lost.map((f) => f.entityId) } }, attributes: ['id', 'tenantId', 'status', 'startsAt'] })
      : Promise.resolve([] as Appointment[]),
    moved.length
      ? AgentFollowUp.findAll({
        where: { tenantId: { [Op.in]: ctx.ids }, agentCode: 'citas', entityType: 'appointment', entityId: { [Op.in]: [...new Set(moved.map((a) => a.itemKey))] } },
        attributes: ['tenantId', 'entityId', 'createdAt'],
      })
      : Promise.resolve([] as AgentFollowUp[]),
  ])
  const appointmentOf = new Map(appointments.map((a) => [`${a.tenantId}|${a.id}`, a]))
  for (const f of rows) {
    const tenant = String(f.tenantId)
    if (f.agentCode === 'citas') {
      if (inRange(f.createdAt)) ctx.board.add(tenant, 'citas', 'sent')
      if (!inRange(f.resolvedAt)) continue
      if (f.status === 'won') ctx.board.add(tenant, 'citas', 'confirmed')
      const a = f.status === 'lost' ? appointmentOf.get(`${tenant}|${f.entityId}`) : undefined
      // A tiempo: se canceló (no faltó) antes de la hora de la cita, y el espacio quedó libre.
      if (a && a.status === 'cancelled' && f.resolvedAt! < a.startsAt) ctx.board.add(tenant, 'citas', 'cancelledEarly')
    } else {
      if (inRange(f.createdAt)) ctx.board.add(tenant, 'ventas', 'contacted')
      if (f.status === 'won' && inRange(f.resolvedAt)) {
        ctx.board.add(tenant, 'ventas', 'advanced')
        ctx.board.add(tenant, 'ventas', 'pipeline', num(f.value), ctx.currency.get(tenant) ?? 'CRC')
      }
    }
  }
  const remindedAt = new Map(remindedBeforeMove.map((f) => [`${f.tenantId}|${f.entityId}`, f.createdAt]))
  for (const a of moved) {
    const at = remindedAt.get(`${a.tenant}|${a.itemKey}`)
    if (at && at < a.at) ctx.board.add(a.tenant, 'citas', 'moved')
  }
}

/** Fechas conocidas de los recordatorios de un cobro y si falta alguna (envíos anteriores a la bitácora). */
type Timeline = { tenant: string; receivable: string; currency: string; times: number[]; incomplete: boolean; first: number; last: number }

/**
 * Cobros: recordatorios del periodo y abonos registrados hasta ATTRIBUTION_DAYS días después de un
 * recordatorio. Si a un cobro le falta la fecha de algún recordatorio, la cifra queda «aproximada»
 * (nunca se inventa la fecha: el abono que no cae en una ventana conocida no se suma).
 */
async function countCollections(ctx: Ctx): Promise<void> {
  const followUps = await AgentFollowUp.findAll({
    where: { tenantId: { [Op.in]: ctx.ids }, agentCode: 'cobros', entityType: 'receivable', createdAt: { [Op.lt]: ctx.end }, lastSentAt: { [Op.gte]: new Date(ctx.start.getTime() - WINDOW_MS) } },
    attributes: ['id', 'tenantId', 'entityId', 'attempts', 'currency', 'createdAt', 'lastSentAt'],
  })
  if (!followUps.length) return
  const [logs, payments] = await Promise.all([
    AuditLog.findAll({
      where: { tenantId: { [Op.in]: ctx.ids }, action: { [Op.in]: REMIND_ACTIONS }, entityType: 'agent_follow_up', entityId: { [Op.in]: followUps.map((f) => String(f.id)) } },
      attributes: ['tenantId', 'entityId', 'metadata', 'createdAt'],
    }),
    AuditLog.findAll({
      where: { tenantId: { [Op.in]: ctx.ids }, action: 'receivable.payment', entityType: 'receivable', entityId: { [Op.in]: [...new Set(followUps.map((f) => String(f.entityId)))] }, createdAt: range(ctx) },
      attributes: ['tenantId', 'entityId', 'metadata', 'createdAt'],
    }),
  ])
  const logged = new Map<string, number[]>()
  for (const l of logs) {
    const at = Date.parse(String(meta(l.metadata).at ?? '')) || l.createdAt.getTime()
    logged.set(`${l.tenantId}|${l.entityId}`, [...(logged.get(`${l.tenantId}|${l.entityId}`) ?? []), at])
  }
  const timelines: Timeline[] = followUps.map((f) => {
    const times: number[] = []
    for (const t of [f.createdAt.getTime(), f.lastSentAt.getTime(), ...(logged.get(`${f.tenantId}|${f.id}`) ?? [])].sort((a, b) => a - b)) {
      if (!times.length || t - times.at(-1)! > SAME_SEND_MS) times.push(t)
    }
    return {
      tenant: String(f.tenantId), receivable: String(f.entityId), currency: f.currency ?? ctx.currency.get(String(f.tenantId)) ?? 'CRC',
      times, incomplete: f.attempts > times.length, first: f.createdAt.getTime(), last: f.lastSentAt.getTime(),
    }
  })
  const start = ctx.start.getTime()
  const end = ctx.end.getTime()
  for (const t of timelines) {
    for (const at of t.times) if (at >= start && at < end) ctx.board.add(t.tenant, 'cobros', 'reminders')
    // Un recordatorio sin fecha pudo caer en el periodo.
    if (t.incomplete && t.first < end && t.last >= start) ctx.board.approximate(t.tenant, 'cobros', 'reminders')
  }
  const byReceivable = new Map<string, Timeline[]>()
  for (const t of timelines) byReceivable.set(`${t.tenant}|${t.receivable}`, [...(byReceivable.get(`${t.tenant}|${t.receivable}`) ?? []), t])
  const paid = new Set<string>()
  for (const p of payments) {
    const key = `${p.tenantId}|${p.entityId}`
    const at = p.createdAt.getTime()
    const lines = byReceivable.get(key) ?? []
    const amount = num(meta(p.metadata).amount)
    const hit = lines.find((t) => t.times.some((s) => s <= at && at <= s + WINDOW_MS))
    if (hit) {
      ctx.board.add(hit.tenant, 'cobros', 'payments')
      ctx.board.add(hit.tenant, 'cobros', 'recovered', amount, hit.currency)
      if (!paid.has(key)) ctx.board.add(hit.tenant, 'cobros', 'accountsPaid')
      paid.add(key)
    } else {
      const maybe = lines.find((t) => t.incomplete && t.first <= at && at <= t.last + WINDOW_MS)
      if (maybe) ctx.board.approximate(maybe.tenant, 'cobros', 'recovered', maybe.currency)
    }
  }
}

/** Facturas de proveedor que registró el agente y la empresa aprobó (las pendientes o rechazadas no). */
async function countInvoices(ctx: Ctx): Promise<void> {
  const rows = (await SupplierInvoice.findAll({
    attributes: ['tenantId', [fn('COUNT', col('id')), 'total']],
    where: { tenantId: { [Op.in]: ctx.ids }, runId: { [Op.ne]: null }, status: 'approved', createdAt: range(ctx) },
    group: ['tenantId'],
    raw: true,
  })) as unknown as Array<{ tenantId: unknown; total: unknown }>
  for (const r of rows) ctx.board.add(String(r.tenantId), 'facturas', 'invoices', num(r.total))
}

export type TenantRef = { id: string; timezone: string; currency: string }
export type CoreValue = { metrics: ValueMetric[]; minutesSaved: number; runs: Reliability }

let agentCodes: Map<string, string> | null = null
async function codeMap(): Promise<Map<string, string>> {
  // Catálogo pequeño y fijo: una consulta por proceso.
  agentCodes ??= new Map((await Agent.findAll({ attributes: ['id', 'code'] })).map((a) => [String(a.id), a.code]))
  return agentCodes
}

/** Para pruebas que crean agentes después de una consulta. */
export const resetAgentValueCache = () => { agentCodes = null }

/**
 * Valor por empresa y agente de un grupo de empresas de la MISMA zona horaria en un periodo.
 * ~15 consultas agregadas por llamada, sin importar cuántas empresas haya en el grupo.
 */
export async function valueFor(tenants: readonly TenantRef[], start: Date, end: Date): Promise<Map<string, Map<string, CoreValue>>> {
  const out = new Map<string, Map<string, CoreValue>>()
  if (!tenants.length) return out
  const ctx: Ctx = {
    ids: tenants.map((t) => t.id), timezone: tenants[0]!.timezone, currency: new Map(tenants.map((t) => [t.id, t.currency])),
    start, end, board: new Board(), codeOf: await codeMap(),
  }
  const actions = await actionsOf(ctx)
  const counted = countActions(ctx, actions)
  const [runs] = await Promise.all([runsOf(ctx), counted, countConversations(ctx, counted), countLeadsWon(ctx), countFollowUps(ctx, actions), countCollections(ctx), countInvoices(ctx)])
  for (const t of tenants) {
    const byCode = new Map<string, CoreValue>()
    for (const code of new Set([...ctx.board.codes(t.id), ...(runs.get(t.id)?.keys() ?? [])])) {
      const metrics = ctx.board.metrics(t.id, code)
      byCode.set(code, { metrics, minutesSaved: minutesSaved(code, metrics), runs: runs.get(t.id)?.get(code) ?? { total: 0, ok: 0, approval: 0, verification: 0, error: 0 } })
    }
    out.set(t.id, byCode)
  }
  return out
}

/* ───────────── Precio de la licencia ───────────── */

export type LicensePrice = { price: string; tax: string; total: string; currency: string }

/** Precio mensual publicado de cada agente suelto (agent_products), sin y con IVA. */
async function prices(): Promise<Map<string, LicensePrice>> {
  const rows = await AgentProduct.findAll({ where: { kind: 'agent', isActive: true }, attributes: ['code', 'price', 'currency'] })
  return new Map(rows.map((p) => {
    const a = amounts(p.price)
    return [p.code, { price: a.subtotal, tax: a.tax, total: a.total, currency: p.currency ?? 'CRC' }] as const
  }))
}

/* ───────────── Vista de la empresa ───────────── */

export type SetupHints = { missing: { data: string[]; action: string | null }; catalog: boolean; hours: boolean; whatsapp: boolean; schedule: boolean }
export type AgentValueView = {
  code: string
  name: string
  licensed: boolean
  active: boolean
  metrics: ValueMetric[]
  minutesSaved: number
  runs: Reliability
  previous: { metrics: ValueMetric[]; minutesSaved: number; runs: number }
  price: LicensePrice | null
  /** Sin actividad: qué falta para que trabaje. */
  setup: SetupHints | null
}

/** Qué le falta a la empresa para que un agente sin actividad trabaje (los avisos del panel). */
async function setupHints(tenantId: Id, codes: readonly string[]): Promise<Map<string, SetupHints>> {
  if (!codes.length) return new Map()
  const [modules, catalog, whatsapp, schedules] = await Promise.all([
    enabledModules(tenantId),
    codes.some((c) => CATALOG_AGENTS.includes(c)) ? catalogStatus(tenantId) : Promise.resolve(null),
    WahaSession.count({ where: { tenantId, enabled: true } }),
    AgentSchedule.findAll({ where: { tenantId, enabled: true }, attributes: ['agentCode'] }),
  ])
  const hours = codes.includes('atencion') ? await agendaReady(tenantId, modules) : true
  const scheduled = new Set(schedules.map((s) => s.agentCode))
  return new Map(codes.map((code) => [code, {
    missing: missingFor(code, modules),
    catalog: CATALOG_AGENTS.includes(code) && catalog?.empty === true,
    hours: code === 'atencion' && modules.includes('appointments') && !hours,
    whatsapp: (code === 'atencion' || code === 'rag') && whatsapp === 0,
    schedule: code in AUTO_PLANS && !scheduled.has(code),
  }]))
}

const hasActivity = (v: CoreValue | undefined) => !!v && (v.runs.total > 0 || v.metrics.some((m) => m.value > 0))

/**
 * GET /api/agents/value: los agentes con licencia (y los que trabajaron en el mes aunque la licencia
 * ya venció), con su resultado, el del mes anterior y el precio de su licencia.
 */
export async function tenantAgentValue(tenantId: Id, month: string | null | undefined, now = new Date()) {
  const tenant = await Tenant.findByPk(tenantId, { attributes: ['id', 'timezone', 'currency', 'isPlatform'] })
  if (!tenant) throw new HttpError(404, 'Empresa no encontrada')
  const ref: TenantRef = { id: String(tenant.id), timezone: tenant.timezone ?? 'America/Costa_Rica', currency: tenant.currency ?? 'CRC' }
  const { current, previous } = periodsFor(month, ref.timezone, now)
  const [now_, before, licenses, priceOf] = await Promise.all([
    valueFor([ref], current.start, current.end),
    valueFor([ref], previous.start, previous.end),
    AgentLicense.findAll({ where: { tenantId, ...AgentLicense.activeAt(now) }, include: [{ model: Agent, attributes: ['code'] }], attributes: ['id'] }),
    prices(),
  ])
  const licensed = new Set(licenses.map((l) => (l as unknown as { Agent: { code: string } }).Agent.code))
  const thisMonth = now_.get(ref.id) ?? new Map<string, CoreValue>()
  const lastMonth = before.get(ref.id) ?? new Map<string, CoreValue>()
  const catalog = agentsForTenant(tenant.isPlatform === true)
  const shown = catalog.filter((a) => licensed.has(a.code) || hasActivity(thisMonth.get(a.code)))
  const idle = shown.filter((a) => !hasActivity(thisMonth.get(a.code))).map((a) => a.code)
  const hints = await setupHints(tenantId, idle)
  const empty: Reliability = { total: 0, ok: 0, approval: 0, verification: 0, error: 0 }
  const agents: AgentValueView[] = shown.map((a) => {
    const v = thisMonth.get(a.code)
    const p = lastMonth.get(a.code)
    return {
      code: a.code,
      name: a.name,
      licensed: licensed.has(a.code),
      active: hasActivity(v),
      metrics: v?.metrics ?? [],
      minutesSaved: v?.minutesSaved ?? 0,
      runs: v?.runs ?? empty,
      previous: { metrics: p?.metrics ?? [], minutesSaved: p?.minutesSaved ?? 0, runs: p?.runs.total ?? 0 },
      price: priceOf.get(a.code) ?? null,
      setup: hints.get(a.code) ?? null,
    }
  })
  return {
    month: current.month,
    partial: current.partial,
    timezone: ref.timezone,
    compare: { month: previous.month, until: previous.end.toISOString() },
    assumptions: { attributionDays: ATTRIBUTION_DAYS, minutes: MINUTES_PER_ACTION },
    agents,
    totals: { minutesSaved: agents.reduce((s, a) => s + a.minutesSaved, 0) },
  }
}

/* ───────────── Vista de la plataforma (/admin) ───────────── */

export type PlatformFilters = { excludePlatform: boolean; excludeTest: boolean }

/** Costo estimado de IA (₡) por empresa y agente en el periodo: tokens × tarifa del modelo de su nivel. */
async function aiCost(ids: string[], start: Date, end: Date, codeOf: Map<string, string>): Promise<Map<string, number>> {
  const rows = (await AgentRun.findAll({
    attributes: ['tenantId', 'agentId', [fn('SUM', col('prompt_tokens')), 'prompt'], [fn('SUM', col('completion_tokens')), 'completion'], [fn('SUM', col('cache_hit_tokens')), 'hit']],
    where: { tenantId: { [Op.in]: ids }, executedAt: { [Op.gte]: start, [Op.lt]: end } },
    group: ['tenantId', 'agentId'],
    raw: true,
  })) as unknown as Array<{ tenantId: unknown; agentId: unknown; prompt: unknown; completion: unknown; hit: unknown }>
  const out = new Map<string, number>()
  for (const r of rows) {
    const code = codeOf.get(String(r.agentId))
    if (!code) continue
    const hit = num(r.hit)
    const usd = costUsd({ miss: Math.max(num(r.prompt) - hit, 0), hit, output: num(r.completion) }, modelFor(code))
    out.set(`${r.tenantId}|${code}`, Math.round(usd * config.payments.crcPerUsd * 100) / 100)
  }
  return out
}

/**
 * GET /api/admin/agents/value: por empresa y agente, el valor del mes, la fiabilidad, el costo de IA y
 * el margen frente al precio de lista; y las licencias activas sin uso en 30 días.
 * Consultas: ~16 por zona horaria distinta + 4, sin importar el número de empresas.
 */
export async function platformAgentValue(month: string | null | undefined, filters: PlatformFilters, now = new Date()) {
  const platformTz = 'America/Costa_Rica'
  const key = month ?? currentMonth(platformTz, now)
  const tenants = await Tenant.findAll({
    where: {
      ...(filters.excludePlatform ? { isPlatform: false } : {}),
      ...(filters.excludeTest ? { [Op.or]: [{ isTest: null }, { isTest: false }] } : {}),
    },
    attributes: ['id', 'name', 'timezone', 'currency', 'isPlatform', 'isTest'],
  })
  const ids = tenants.map((t) => String(t.id))
  const codeOf = await codeMap()
  const [licenses, lastRuns, priceOf] = await Promise.all([
    ids.length ? AgentLicense.findAll({ where: { tenantId: { [Op.in]: ids }, ...AgentLicense.activeAt(now) }, include: [{ model: Agent, attributes: ['code'] }], attributes: ['tenantId', 'source', 'activeFrom'] }) : Promise.resolve([] as AgentLicense[]),
    ids.length
      ? (AgentRun.findAll({ attributes: ['tenantId', 'agentId', [fn('MAX', col('executed_at')), 'last']], where: { tenantId: { [Op.in]: ids } }, group: ['tenantId', 'agentId'], raw: true }) as unknown as Promise<Array<{ tenantId: unknown; agentId: unknown; last: unknown }>>)
      : Promise.resolve([]),
    prices(),
  ])
  // Una consulta por grupo de empresas con la misma zona horaria (el mes empieza a otra hora).
  const byZone = new Map<string, TenantRef[]>()
  for (const t of tenants) {
    const ref = { id: String(t.id), timezone: t.timezone ?? platformTz, currency: t.currency ?? 'CRC' }
    byZone.set(ref.timezone, [...(byZone.get(ref.timezone) ?? []), ref])
  }
  const values = new Map<string, Map<string, CoreValue>>()
  const costs = new Map<string, number>()
  for (const [zone, refs] of byZone) {
    // A la medianoche de un mes nuevo, una zona más atrasada todavía no lo empezó: no tiene cifras.
    if (key > currentMonth(zone, now)) continue
    const { current } = periodsFor(key, zone, now)
    const [v, c] = await Promise.all([valueFor(refs, current.start, current.end), aiCost(refs.map((r) => r.id), current.start, current.end, codeOf)])
    for (const [id, m] of v) values.set(id, m)
    for (const [k, n] of c) costs.set(k, n)
  }
  const sourceOf = new Map(licenses.map((l) => [`${l.tenantId}|${(l as unknown as { Agent: { code: string } }).Agent.code}`, l]))
  const nameOf = new Map(tenants.map((t) => [String(t.id), t]))
  const rows = []
  for (const t of tenants) {
    const id = String(t.id)
    const m = values.get(id) ?? new Map<string, CoreValue>()
    const codes = new Set([...m.keys(), ...licenses.filter((l) => String(l.tenantId) === id).map((l) => (l as unknown as { Agent: { code: string } }).Agent.code)])
    for (const code of codes) {
      const v = m.get(code)
      const price = priceOf.get(code) ?? null
      const cost = costs.get(`${id}|${code}`) ?? 0
      const license = sourceOf.get(`${id}|${code}`)
      rows.push({
        tenantId: id, tenantName: t.name, isTest: t.isTest === true, isPlatform: t.isPlatform === true,
        code, name: AGENTS.find((a) => a.code === code)?.name ?? code,
        licenseSource: license?.source ?? null,
        metrics: v?.metrics ?? [], minutesSaved: v?.minutesSaved ?? 0,
        runs: v?.runs ?? { total: 0, ok: 0, approval: 0, verification: 0, error: 0 },
        aiCost: cost.toFixed(2),
        price: price?.price ?? null,
        // Ingreso real: solo una licencia pagada aporta su precio (sin IVA). Prueba, cortesía o manual: sin
        // ingreso ni margen; se ve su origen y su costo de IA.
        revenue: license?.source === 'paid' && price ? price.price : null,
        margin: license?.source === 'paid' && price ? (Number(price.price) - cost).toFixed(2) : null,
      })
    }
  }
  const lastOf = new Map(lastRuns.map((r) => [`${r.tenantId}|${codeOf.get(String(r.agentId))}`, r.last ? new Date(String(r.last)) : null]))
  const since = new Date(now.getTime() - IDLE_LICENSE_DAYS * DAY_MS)
  const idle = licenses.flatMap((l) => {
    const code = (l as unknown as { Agent: { code: string } }).Agent.code
    const last = lastOf.get(`${l.tenantId}|${code}`) ?? null
    if (last && last >= since) return []
    return [{ tenantId: String(l.tenantId), tenantName: nameOf.get(String(l.tenantId))?.name ?? '', code, licenseSource: l.source, activeFrom: l.activeFrom, lastRunAt: last }]
  })
  rows.sort((a, b) => a.tenantName.localeCompare(b.tenantName, 'es') || a.code.localeCompare(b.code))
  idle.sort((a, b) => (a.lastRunAt?.getTime() ?? 0) - (b.lastRunAt?.getTime() ?? 0) || a.tenantName.localeCompare(b.tenantName, 'es'))
  return { month: key, filters, idleDays: IDLE_LICENSE_DAYS, rows, idle }
}
