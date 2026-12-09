import type { Request, Response } from 'express'
import { AuditLog, ClientRequest, Subscription, SubscriptionPayment, Tenant, User } from '../models/index.js'
import { validatedQuery } from '../middlewares/validateRequest.js'
import { csvLabel, sendCsv, type CsvColumn } from '../utils/csv.js'
import { tenantNames } from '../utils/names.js'
import { bvaRequestsWhere } from './adminRequestController.js'
import type { ExportKind, exportSchema } from '../validators/adminTools.js'

/** Tope de filas por archivo: suficiente para el panel y sin tumbar el servidor. */
const MAX_ROWS = 5000

const STATUS: Record<string, string> = {
  trial: 'En prueba', active: 'Activa', suspended: 'Suspendida', cancelled: 'Cancelada',
  trialing: 'En prueba', past_due: 'Atrasada', invited: 'Invitada', disabled: 'Desactivada',
  owner: 'Dueño', admin: 'Administrador', agent: 'Colaborador', viewer: 'Solo lectura',
  in_progress: 'En curso', closed: 'Cerrada',
}
const label = (value: string | null | undefined) => (value ? (STATUS[value] ?? csvLabel(value)) : '')
const PERSON: Record<string, string> = { active: 'Activo', invited: 'Invitado', disabled: 'Desactivado' }

type Export = { name: string; rows: () => Promise<unknown[]>; columns: CsvColumn<never>[] }

/** Agrega el nombre de la empresa a cada fila. */
async function named<T extends { tenantId?: unknown; toJSON(): object }>(rows: T[]) {
  const names = await tenantNames(rows.map((r) => r.tenantId as string))
  return rows.map((r) => ({ ...(r.toJSON() as Record<string, unknown>), tenant: names.get(String(r.tenantId)) ?? '' }))
}

const EXPORTS: Record<ExportKind, Export> = {
  empresas: {
    name: 'empresas',
    rows: async () => (await Tenant.findAll({ where: { isPlatform: false }, order: [['createdAt', 'DESC']], limit: MAX_ROWS })).map((t) => t.toJSON()),
    columns: [
      { label: 'Empresa', value: (t: { name: string }) => t.name },
      { label: 'Identificador', value: (t: { slug: string }) => t.slug },
      { label: 'Rubro', value: (t: { industry: string }) => t.industry },
      { label: 'Estado', value: (t: { status: string }) => label(t.status) },
      { label: 'País', value: (t: { country: string }) => t.country },
      { label: 'Alta', value: (t: { createdAt: Date }) => t.createdAt },
    ] as CsvColumn<never>[],
  },
  usuarios: {
    name: 'usuarios',
    rows: async () => named(await User.findAll({ attributes: { exclude: ['passwordHash'] }, order: [['tenantId', 'ASC'], ['id', 'ASC']], limit: MAX_ROWS })),
    columns: [
      { label: 'Empresa', value: (u: { tenant: string }) => u.tenant },
      { label: 'Nombre', value: (u: { fullName: string }) => u.fullName },
      { label: 'Correo', value: (u: { email: string }) => u.email },
      { label: 'Rol', value: (u: { role: string }) => label(u.role) },
      { label: 'Estado', value: (u: { status: string }) => PERSON[u.status] ?? label(u.status) },
      { label: 'Último ingreso', value: (u: { lastLoginAt: Date | null }) => u.lastLoginAt },
    ] as CsvColumn<never>[],
  },
  suscripciones: {
    name: 'suscripciones',
    rows: async () => named(await Subscription.findAll({ order: [['currentPeriodEnd', 'ASC']], limit: MAX_ROWS })),
    columns: [
      { label: 'Empresa', value: (s: { tenant: string }) => s.tenant },
      { label: 'Plan', value: (s: { plan: string }) => s.plan },
      { label: 'Ciclo', value: (s: { billingCycle: string }) => (s.billingCycle === 'yearly' ? 'Anual' : 'Mensual') },
      { label: 'Precio', value: (s: { price: string }) => s.price },
      { label: 'Moneda', value: (s: { currency: string }) => s.currency },
      { label: 'Estado', value: (s: { status: string }) => label(s.status) },
      { label: 'Inicio del periodo', value: (s: { currentPeriodStart: string }) => s.currentPeriodStart },
      { label: 'Vence', value: (s: { currentPeriodEnd: string }) => s.currentPeriodEnd },
    ] as CsvColumn<never>[],
  },
  pagos: {
    name: 'pagos',
    rows: async () => named(await SubscriptionPayment.findAll({ order: [['paidOn', 'DESC'], ['id', 'DESC']], limit: MAX_ROWS })),
    columns: [
      { label: 'Fecha', value: (p: { paidOn: string }) => p.paidOn },
      { label: 'Empresa', value: (p: { tenant: string }) => p.tenant },
      { label: 'Monto', value: (p: { amount: string }) => p.amount },
      { label: 'Moneda', value: (p: { currency: string }) => p.currency },
      { label: 'Método', value: (p: { method: string }) => label(p.method) },
      { label: 'Estado', value: (p: { status: string }) => label(p.status) },
      { label: 'Comprobante', value: (p: { reference: string | null }) => p.reference },
    ] as CsvColumn<never>[],
  },
  solicitudes: {
    name: 'solicitudes-bva',
    rows: async () => (await ClientRequest.findAll({ where: await bvaRequestsWhere(), order: [['id', 'DESC']], limit: MAX_ROWS })).map((r) => r.toJSON()),
    columns: [
      { label: 'Fecha', value: (r: { createdAt: Date }) => r.createdAt },
      { label: 'Nombre', value: (r: { name: string }) => r.name },
      { label: 'Correo', value: (r: { email: string }) => r.email },
      { label: 'Teléfono', value: (r: { phone: string | null }) => r.phone },
      { label: 'Tipo', value: (r: { type: string }) => r.type },
      { label: 'Interés', value: (r: { offering: string | null }) => r.offering },
      { label: 'Estado', value: (r: { status: string }) => label(r.status) },
    ] as CsvColumn<never>[],
  },
  bitacora: {
    name: 'bitacora',
    rows: async () => named(await AuditLog.findAll({ order: [['id', 'DESC']], limit: MAX_ROWS })),
    columns: [
      { label: 'Fecha', value: (a: { createdAt: Date }) => a.createdAt },
      { label: 'Quién', value: (a: { actorLabel: string | null; actorKind: string }) => a.actorLabel ?? a.actorKind },
      { label: 'Acción', value: (a: { action: string }) => a.action },
      { label: 'Empresa', value: (a: { tenant: string }) => a.tenant },
      { label: 'IP', value: (a: { ip: string | null }) => a.ip },
    ] as CsvColumn<never>[],
  },
}

/** GET /api/admin/export?tipo= — descarga la tabla en CSV (queda en la bitácora). */
export async function exportTable(req: Request, res: Response): Promise<void> {
  const { tipo } = validatedQuery<typeof exportSchema>(res)
  const spec = EXPORTS[tipo]
  await sendCsv(req, res, spec.name, spec.columns, (await spec.rows()) as never[])
}
