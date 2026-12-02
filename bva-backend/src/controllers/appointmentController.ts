import type { Request, Response } from 'express'
import { Op, type Transaction } from 'sequelize'
import { Customer } from '../models/crm.js'
import { Appointment, Service, Staff } from '../models/serviceModule.js'
import { findOwned, resolveCustomer } from '../services/ownedRecords.js'
import { csvLabel, sendCsv } from '../utils/csv.js'
import { HttpError } from '../utils/httpError.js'
import { escapeLike } from '../utils/sanitize.js'
import { decimal, auditedWrite, entry, listParams, maskName, optionalRefId, paged, personal, refId, tenantActor, type TenantActor } from '../utils/tenantData.js'
import { bodyOf, dateValue, oneOf, optionalText, queryText } from '../utils/validate.js'

const STATUSES = ['scheduled', 'confirmed', 'completed', 'cancelled', 'no_show'] as const
/** Estados que no ocupan la agenda del profesional. */
const FREE = ['cancelled', 'no_show']
const MAX_MS = 24 * 3600_000

type Row = Appointment & { Customer?: Customer; Service?: Service; Staff?: Staff | null }

const appointmentView = (actor: TenantActor, a: Row) => ({
  id: a.id,
  customerId: a.customerId,
  customer: actor.seesPersonal ? (a.Customer?.fullName ?? null) : maskName(a.Customer?.fullName),
  customerPhone: personal(actor, a.Customer?.phone ?? null),
  serviceId: a.serviceId,
  service: a.Service?.name ?? null,
  staffId: a.staffId ?? null,
  staff: a.Staff?.fullName ?? null,
  startsAt: a.startsAt,
  endsAt: a.endsAt,
  status: a.status,
  price: decimal(a.price),
  notes: personal(actor, a.notes ?? null),
})

const INCLUDE = [
  { model: Customer, attributes: ['id', 'fullName', 'phone'] },
  { model: Service, attributes: ['id', 'name'] },
  { model: Staff, attributes: ['id', 'fullName'] },
]

/**
 * Sin choques: el mismo profesional no puede tener dos citas que se traslapen. Se bloquea la fila
 * del profesional dentro de la transacción para que dos reservas simultáneas no pasen a la vez.
 */
export async function assertStaffFree(
  tenantId: string, staffId: string | number | null | undefined, startsAt: Date, endsAt: Date, excludeId: string | number | null, transaction: Transaction,
): Promise<void> {
  if (!staffId) return
  await Staff.findOne({ where: { id: staffId, tenantId }, lock: transaction.LOCK.UPDATE, transaction })
  const clash = await Appointment.findOne({
    where: {
      tenantId,
      staffId,
      status: { [Op.notIn]: FREE },
      startsAt: { [Op.lt]: endsAt },
      endsAt: { [Op.gt]: startsAt },
      ...(excludeId ? { id: { [Op.ne]: excludeId } } : {}),
    },
    // Lectura con bloqueo: en MySQL ve también lo que otra transacción acaba de confirmar.
    lock: transaction.LOCK.UPDATE,
    transaction,
  })
  if (clash) throw new HttpError(409, 'El profesional ya tiene una cita en ese horario')
}

function timeRange(startsRaw: unknown, endsRaw: unknown, durationMin: number) {
  const startsAt = dateValue(startsRaw, 'Inicio')
  const endsAt = endsRaw === undefined || endsRaw === null || endsRaw === '' ? new Date(startsAt.getTime() + durationMin * 60_000) : dateValue(endsRaw, 'Fin')
  if (endsAt <= startsAt) throw new HttpError(400, 'La cita debe terminar después de empezar')
  if (endsAt.getTime() - startsAt.getTime() > MAX_MS) throw new HttpError(400, 'Una cita no puede durar más de 24 horas')
  return { startsAt, endsAt }
}

/** GET /api/agenda/appointments?from=&to=&status=&staffId=&q=&format=csv — agenda por rango (por defecto, 7 días). */
export async function listAppointments(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const p = listParams(req, STATUSES)
  const from = p.from ?? new Date(new Date().setUTCHours(0, 0, 0, 0))
  const to = p.to ?? new Date(from.getTime() + 7 * 86_400_000)
  if (to.getTime() - from.getTime() > 370 * 86_400_000) throw new HttpError(400, 'El rango máximo es de un año')
  const staffId = queryText(req.query.staffId, 20)
  const where = {
    tenantId: actor.tenantId,
    startsAt: { [Op.gte]: from, [Op.lt]: to },
    ...(p.status ? { status: p.status } : {}),
    ...(staffId ? { staffId: refId(staffId, 'Profesional') } : {}),
    ...(p.q && actor.seesPersonal ? { '$Customer.full_name$': { [Op.like]: `%${escapeLike(p.q)}%` } } : {}),
  }
  const { rows, count } = await Appointment.findAndCountAll({ where, include: INCLUDE, order: [['startsAt', 'ASC']], limit: p.limit, offset: p.offset })
  const items = (rows as Row[]).map((a) => appointmentView(actor, a))
  if (p.csv) {
    return sendCsv(req, res, 'citas', [
      { label: 'Inicio', value: (a) => a.startsAt },
      { label: 'Fin', value: (a) => a.endsAt },
      { label: 'Cliente', value: (a) => a.customer },
      { label: 'Servicio', value: (a) => a.service },
      { label: 'Profesional', value: (a) => a.staff },
      { label: 'Estado', value: (a) => csvLabel(a.status) },
      { label: 'Precio', value: (a) => a.price },
    ], items)
  }
  res.json({ ...paged(items, count, p.page, p.limit), from, to })
}

/** POST /api/agenda/appointments { customerId | customer, serviceId, staffId?, startsAt, endsAt?, notes? } */
export async function createAppointment(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const body = bodyOf(req)
  const notes = optionalText(body.notes, 'Notas', 1000) ?? null
  const created = await auditedWrite(req, async (transaction) => {
    const service = await findOwned(Service, actor.tenantId, body.serviceId, 'Servicio', { transaction })
    if (!service.isActive) throw new HttpError(400, 'Ese servicio no está activo')
    const staffId = optionalRefId(body.staffId, 'Profesional') ?? null
    if (staffId) await findOwned(Staff, actor.tenantId, staffId, 'Profesional', { transaction })
    const { startsAt, endsAt } = timeRange(body.startsAt, body.endsAt, service.durationMin)
    const customer = await resolveCustomer(actor, body, transaction)
    await assertStaffFree(actor.tenantId, staffId, startsAt, endsAt, null, transaction)
    // El precio lo pone el servidor desde el catálogo, no el navegador.
    const row = await Appointment.create(
      { tenantId: actor.tenantId, assignedTo: actor.userId, customerId: customer.id, serviceId: service.id, staffId, startsAt, endsAt, price: service.price, notes },
      { transaction },
    )
    return { result: row, entry: entry(actor, 'agenda.appointment.create', 'appointment', row.id, { startsAt, staffId }) }
  })
  const full = await Appointment.findOne({ where: { id: created.id, tenantId: actor.tenantId }, include: INCLUDE })
  res.status(201).json({ appointment: appointmentView(actor, full as Row) })
}

/** PATCH /api/agenda/appointments/:id { startsAt?, endsAt?, staffId?, status?, notes? } — reprogramar o cambiar estado. */
export async function updateAppointment(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const body = bodyOf(req)
  const status = body.status === undefined ? undefined : oneOf(body.status, STATUSES, 'Estado')
  if (status === 'cancelled' && !actor.canManage) throw new HttpError(403, 'Solo el dueño o un administrador puede cancelar citas')
  const updated = await auditedWrite(req, async (transaction) => {
    const row = await findOwned(Appointment, actor.tenantId, req.params.id, 'Cita', { transaction, lock: transaction.LOCK.UPDATE })
    if (row.status === 'cancelled' || row.status === 'completed') throw new HttpError(409, 'La cita ya está cerrada')
    const changes: Partial<Pick<Appointment, 'startsAt' | 'endsAt' | 'staffId' | 'status' | 'notes'>> = {}
    const staffId = optionalRefId(body.staffId, 'Profesional')
    if (staffId) await findOwned(Staff, actor.tenantId, staffId, 'Profesional', { transaction })
    if (staffId !== undefined) changes.staffId = staffId
    if (body.startsAt !== undefined) {
      const duration = (row.endsAt.getTime() - row.startsAt.getTime()) / 60_000
      Object.assign(changes, timeRange(body.startsAt, body.endsAt, duration))
    }
    if (status) changes.status = status
    if (body.notes !== undefined) changes.notes = optionalText(body.notes, 'Notas', 1000) ?? null
    const next = { ...row.get(), ...changes }
    if (!FREE.includes(next.status)) await assertStaffFree(actor.tenantId, next.staffId, next.startsAt, next.endsAt, row.id, transaction)
    await row.update(changes, { transaction })
    return { result: row, entry: entry(actor, 'agenda.appointment.update', 'appointment', row.id, { fields: Object.keys(changes), status: row.status }) }
  })
  const full = await Appointment.findOne({ where: { id: updated.id, tenantId: actor.tenantId }, include: INCLUDE })
  res.json({ appointment: appointmentView(actor, full as Row) })
}

/** POST /api/agenda/appointments/:id/cancel — solo owner o admin (matriz de permisos). */
export async function cancelAppointment(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  await auditedWrite(req, async (transaction) => {
    const row = await findOwned(Appointment, actor.tenantId, req.params.id, 'Cita', { transaction, lock: transaction.LOCK.UPDATE })
    if (row.status === 'cancelled') throw new HttpError(409, 'La cita ya estaba cancelada')
    await row.update({ status: 'cancelled' }, { transaction })
    return { result: row, entry: entry(actor, 'agenda.appointment.cancel', 'appointment', row.id) }
  })
  res.status(204).end()
}
