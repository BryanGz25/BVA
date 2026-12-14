import { Op } from 'sequelize'
import { AgentRun, DeletionRequest, Dispatch, Lead, SocialPost, Staff, SupplierInvoice, WahaMessage } from '../models/index.js'
import { aguinaldo, aguinaldoPeriod, vacationDays } from './payroll.js'
import { createAgentDataPort } from './agentDataPort.js'
import { offsetMinutes, todayIn } from '../utils/tenantData.js'
import type { Metric, PendingItem } from './agentResults.js'

/*
 * Cifras de los agentes que no le escriben a clientes, calculadas con los datos de la empresa (sin IA):
 * lo que el dueño quiere saber de cada uno. Cada función devuelve primero la cifra principal.
 */

const DAY_MS = 86_400_000
const round = (n: number) => Math.round(n * 100) / 100
const between = (from: Date, to: Date) => ({ [Op.gte]: from, [Op.lt]: to })

export type InsightContext = { tenantId: string; timezone: string; now: Date; monthStart: Date }

/* ───────────── Inventario ───────────── */

type Stock = { name: string; stock: number; price: number; unitsSold: number; daysLeft: number | null; reorder: number }

async function stockStatus(ctx: InsightContext): Promise<Stock[]> {
  const rows = await createAgentDataPort(ctx.tenantId, { timezone: ctx.timezone }).productMovement(new Date(ctx.now.getTime() - 30 * DAY_MS), ctx.now)
  return rows.map((r) => {
    const daily = r.unitsSold / 30
    const daysLeft = daily > 0 ? Math.floor(r.stock / daily) : null
    // Lo necesario para 30 días de ventas, menos lo que hay.
    return { name: r.name, stock: r.stock, price: Number(r.price), unitsSold: r.unitsSold, daysLeft, reorder: Math.max(0, Math.ceil(daily * 30 - r.stock)) }
  })
}

const atRisk = (s: Stock) => s.daysLeft !== null && s.daysLeft <= 7

async function inventario(ctx: InsightContext): Promise<Metric[]> {
  const stock = await stockStatus(ctx)
  const idle = stock.filter((s) => s.unitsSold === 0 && s.stock > 0)
  return [
    { key: 'atRisk', value: stock.filter(atRisk).length },
    { key: 'outOfStock', value: stock.filter((s) => s.stock <= 0).length },
    { key: 'idleCapital', value: round(idle.reduce((sum, s) => sum + s.stock * s.price, 0)), currency: 'CRC' },
    { key: 'idleProducts', value: idle.length },
  ]
}

export async function restockPending(ctx: InsightContext): Promise<PendingItem[]> {
  return (await stockStatus(ctx))
    .filter(atRisk)
    .sort((a, b) => (a.daysLeft ?? 0) - (b.daysLeft ?? 0))
    .slice(0, 20)
    .map((s, i) => ({ id: `restock-${i}`, kind: 'restock' as const, customerName: s.name, attempts: s.reorder, lastSentAt: ctx.now, at: null, phone: null, daysLeft: s.daysLeft ?? 0 }))
}

/** Productos que casi no se venden: el agente de redes los promociona (así el contenido no es genérico). */
export async function slowMovers(tenantId: string, timezone: string, now: Date, limit = 3): Promise<string[]> {
  const stock = await stockStatus({ tenantId, timezone, now, monthStart: now })
  return stock
    .filter((s) => s.stock > 0)
    .sort((a, b) => a.unitsSold - b.unitsSold || b.stock * b.price - a.stock * a.price)
    .slice(0, limit)
    .map((s) => s.name)
}

/* ───────────── Atención por WhatsApp ───────────── */

/** ¿Fuera de horario? Antes de las 8:00, desde las 18:00 o en domingo, en la hora de la empresa. */
export function outOfHours(at: Date, timezone: string): boolean {
  const local = new Date(at.getTime() + offsetMinutes(timezone, at) * 60_000)
  const hour = local.getUTCHours()
  return local.getUTCDay() === 0 || hour < 8 || hour >= 18
}

async function atencion(ctx: InsightContext): Promise<Metric[]> {
  const inMonth = between(ctx.monthStart, ctx.now)
  const [botMessages, leads, toPerson] = await Promise.all([
    WahaMessage.findAll({ where: { tenantId: ctx.tenantId, sender: 'bot', createdAt: inMonth }, attributes: ['chatId', 'createdAt'] }),
    Lead.count({ where: { tenantId: ctx.tenantId, source: 'whatsapp', createdAt: inMonth } }),
    WahaMessage.count({ where: { tenantId: ctx.tenantId, sender: 'customer', status: 'review', createdAt: inMonth } }),
  ])
  const chats = new Set(botMessages.map((m) => m.chatId))
  const afterHours = new Set(botMessages.filter((m) => outOfHours(m.createdAt, ctx.timezone)).map((m) => m.chatId))
  return [
    { key: 'botChats', value: chats.size },
    { key: 'afterHours', value: afterHours.size },
    { key: 'leadsCaptured', value: leads },
    { key: 'toPerson', value: toPerson },
  ]
}

/* ───────────── Resumen del negocio (analista y contable) ───────────── */

async function analista(ctx: InsightContext): Promise<Metric[]> {
  const port = createAgentDataPort(ctx.tenantId, { timezone: ctx.timezone })
  const weekAgo = new Date(ctx.now.getTime() - 7 * DAY_MS)
  const [week, previous] = await Promise.all([port.salesSummary(weekAgo, ctx.now), port.salesSummary(new Date(weekAgo.getTime() - 7 * DAY_MS), weekAgo)])
  const total = Number(week.paidTotal)
  const before = Number(previous.paidTotal)
  const paidOrders = Object.entries(week.byStatus).filter(([s]) => ['paid', 'shipped', 'delivered'].includes(s)).reduce((n, [, c]) => n + c, 0)
  return [
    { key: 'weekSales', value: round(total), currency: 'CRC' },
    { key: 'weekChange', value: before > 0 ? Math.round(((total - before) / before) * 100) : 0 },
    { key: 'weekOrders', value: paidOrders },
    { key: 'avgTicket', value: paidOrders ? round(total / paidOrders) : 0, currency: 'CRC' },
  ]
}

async function contable(ctx: InsightContext): Promise<Metric[]> {
  const port = createAgentDataPort(ctx.tenantId, { timezone: ctx.timezone })
  const [sales, invoices] = await Promise.all([
    port.salesSummary(ctx.monthStart, ctx.now),
    SupplierInvoice.findAll({ where: { tenantId: ctx.tenantId, status: { [Op.ne]: 'rejected' }, createdAt: between(ctx.monthStart, ctx.now) }, attributes: ['tax', 'currency'] }),
  ])
  const charged = Number(sales.paidTax)
  const credit = invoices.filter((i) => i.currency === 'CRC').reduce((sum, i) => sum + Number(i.tax), 0)
  return [
    { key: 'taxToPay', value: round(Math.max(0, charged - credit)), currency: 'CRC' },
    { key: 'monthIncome', value: round(Number(sales.paidSubtotal)), currency: 'CRC' },
    { key: 'taxCharged', value: round(charged), currency: 'CRC' },
    { key: 'taxCredit', value: round(credit), currency: 'CRC' },
  ]
}

/* ───────────── Marketing, facturas, logística, cumplimiento, reservas ───────────── */

async function marketing(ctx: InsightContext): Promise<Metric[]> {
  const where = { tenantId: ctx.tenantId }
  return [
    { key: 'draftsReady', value: await SocialPost.count({ where: { ...where, status: { [Op.in]: ['draft', 'in_review'] } } }) },
    { key: 'draftsMonth', value: await SocialPost.count({ where: { ...where, createdAt: between(ctx.monthStart, ctx.now) } }) },
    { key: 'approvedMonth', value: await SocialPost.count({ where: { ...where, status: 'approved', approvedAt: between(ctx.monthStart, ctx.now) } }) },
  ]
}

async function facturas(ctx: InsightContext): Promise<Metric[]> {
  const rows = await SupplierInvoice.findAll({ where: { tenantId: ctx.tenantId, createdAt: between(ctx.monthStart, ctx.now) }, attributes: ['tax', 'total', 'currency', 'status'] })
  const crc = rows.filter((r) => r.currency === 'CRC' && r.status !== 'rejected')
  return [
    { key: 'invoicesMonth', value: rows.length },
    { key: 'taxCredit', value: round(crc.reduce((s, r) => s + Number(r.tax), 0)), currency: 'CRC' },
    { key: 'purchases', value: round(crc.reduce((s, r) => s + Number(r.total), 0)), currency: 'CRC' },
    { key: 'toReview', value: await SupplierInvoice.count({ where: { tenantId: ctx.tenantId, status: 'pending' } }) },
  ]
}

async function logistica(ctx: InsightContext): Promise<Metric[]> {
  const rows = await Dispatch.findAll({ where: { tenantId: ctx.tenantId, scheduledFor: between(ctx.monthStart, ctx.now) }, attributes: ['status', 'assignedTo'] })
  const count = (status: string) => rows.filter((r) => r.status === status).length
  return [
    { key: 'delivered', value: count('delivered') },
    { key: 'assigned', value: rows.filter((r) => r.assignedTo !== null).length },
    { key: 'failed', value: count('failed') },
    { key: 'unassigned', value: await Dispatch.count({ where: { tenantId: ctx.tenantId, status: 'pending', assignedTo: null } }) },
  ]
}

async function reservas(ctx: InsightContext): Promise<Metric[]> {
  const rows = await createAgentDataPort(ctx.tenantId, { timezone: ctx.timezone }).occupancy(ctx.now, new Date(ctx.now.getTime() + 30 * DAY_MS))
  const nights = rows.reduce((s, r) => s + r.nightsBooked, 0)
  const available = rows.reduce((s, r) => s + r.nightsAvailable, 0)
  return [
    { key: 'occupancy30', value: available ? Math.round((nights / (nights + available)) * 100) : 0 },
    { key: 'freeNights', value: available },
    { key: 'bookedNights', value: nights },
  ]
}

async function cumplimiento(ctx: InsightContext): Promise<Metric[]> {
  const pending = await DeletionRequest.findAll({ where: { tenantId: ctx.tenantId, status: 'pending' }, attributes: ['createdAt'] })
  const oldest = pending.reduce((max, r) => Math.max(max, Math.floor((ctx.now.getTime() - r.createdAt.getTime()) / DAY_MS)), 0)
  const runs = await AgentRun.findAll({ where: { tenantId: ctx.tenantId, executedAt: between(ctx.monthStart, ctx.now) }, attributes: ['result', 'approvedBy'] })
  return [
    { key: 'dataRequests', value: pending.length },
    { key: 'oldestDays', value: oldest },
    { key: 'aiRuns', value: runs.length },
    { key: 'humanReviewed', value: runs.filter((r) => r.result === 'revisar').length },
  ]
}

/* ───────────── RR. HH.: aguinaldo y vacaciones ───────────── */

async function payroll(ctx: InsightContext) {
  const today = todayIn(ctx.timezone, ctx.now)
  const staff = await Staff.findAll({ where: { tenantId: ctx.tenantId, isActive: true }, attributes: ['fullName', 'monthlySalary', 'hiredOn'], order: [['fullName', 'ASC']] })
  return {
    today,
    people: staff.map((s) => ({
      name: s.fullName,
      salary: s.monthlySalary === null || s.monthlySalary === undefined ? null : Number(s.monthlySalary),
      aguinaldo: s.monthlySalary ? aguinaldo(Number(s.monthlySalary), s.hiredOn ?? null, today) : null,
      vacation: vacationDays(s.hiredOn ?? null, today),
    })),
  }
}

async function rrhh(ctx: InsightContext): Promise<Metric[]> {
  const { today, people } = await payroll(ctx)
  const daysToPay = Math.ceil((new Date(`${aguinaldoPeriod(today).payBy}T00:00:00Z`).getTime() - new Date(`${today}T00:00:00Z`).getTime()) / DAY_MS)
  return [
    { key: 'aguinaldoTotal', value: round(people.reduce((s, p) => s + (p.aguinaldo ?? 0), 0)), currency: 'CRC' },
    { key: 'aguinaldoDays', value: Math.max(0, daysToPay) },
    { key: 'payrollPeople', value: people.filter((p) => p.salary !== null).length },
    { key: 'missingSalary', value: people.filter((p) => p.salary === null).length },
  ]
}

export async function payrollPending(ctx: InsightContext): Promise<PendingItem[]> {
  const { people } = await payroll(ctx)
  return people.map((p, i) => ({ id: `staff-${i}`, kind: 'payroll' as const, customerName: p.name, attempts: 0, lastSentAt: ctx.now, at: null, phone: null, amount: p.aguinaldo, days: p.vacation }))
}

export const INSIGHTS: Record<string, (ctx: InsightContext) => Promise<Metric[]>> = {
  rrhh,
  inventario, atencion, rag: atencion, analista, contable, redes: marketing, multimedia: marketing, facturas, logistica, reservas, cumplimiento,
}
