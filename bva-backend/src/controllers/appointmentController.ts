import type { Request, Response } from 'express'
import { Op } from 'sequelize'
import { Customer } from '../models/crm.js'
import { Appointment, Service, Staff } from '../models/serviceModule.js'
import { findOwned, resolveCustomer } from '../services/ownedRecords.js'
import { FREE_STATUSES as FREE, assertStaffFree, bookableService, endOf } from '../services/agenda.js'
import { csvLabel, sendCsv } from '../utils/csv.js'
import { notifyApproval, settleApproval } from '../services/agendaApprovals.js'
import { HttpError } from '../utils/httpError.js'
import { escapeLike } from '../utils/sanitize.js'
import { decimal, auditedWrite, entry, maskName, paged, personal, tenantActor, type TenantActor } from '../utils/tenantData.js'
import { validated, validatedQuery } from '../middlewares/validateRequest.js'
import type { appointmentChangesSchema, appointmentListSchema, newAppointmentSchema } from '../validators/agenda.js'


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
  /** La agendó la IA y espera aprobación hasta esa hora (null = no espera). */
  approvalUntil: a.status === 'scheduled' ? (a.approvalUntil ?? null) : null,
  bookedVia: a.bookedVia ?? null,
})

const INCLUDE = [
  { model: Customer, attributes: ['id', 'fullName', 'phone'] },
  { model: Service, attributes: ['id', 'name'] },
  { model: Staff, attributes: ['id', 'fullName'] },
]

/** GET /api/agenda/appointments?from=&to=&status=&staffId=&q=&format=csv — agenda por rango (por defecto, 7 días). */
export async function listAppointments(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const p = validatedQuery<typeof appointmentListSchema>(res)
  const { from, to, staffId } = p
  const where = {
    tenantId: actor.tenantId,
    startsAt: { [Op.gte]: from, [Op.lt]: to },
    ...(p.status ? { status: p.status } : {}),
    ...(staffId ? { staffId } : {}),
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
  const body = validated<typeof newAppointmentSchema>(res)
  const notes = body.notes ?? null
  const staffId = body.staffId
  const created = await auditedWrite(req, async (transaction) => {
    const service = await bookableService(actor.tenantId, body.serviceId, transaction)
    if (staffId) await findOwned(Staff, actor.tenantId, staffId, 'Profesional', { transaction })
    const startsAt = body.startsAt
    const endsAt = endOf(startsAt, body.endsAt, service.durationMin)
    const customer = await resolveCustomer(actor, body.customer, transaction)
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
  const body = validated<typeof appointmentChangesSchema>(res)
  const status = body.status
  if (status === 'cancelled' && !actor.canManage) throw new HttpError(403, 'Solo el dueño o un administrador puede cancelar citas')
  const updated = await auditedWrite(req, async (transaction) => {
    const row = await findOwned(Appointment, actor.tenantId, req.params.id, 'Cita', { transaction, lock: transaction.LOCK.UPDATE })
    if (row.status === 'cancelled' || row.status === 'completed') throw new HttpError(409, 'La cita ya está cerrada')
    const changes: Partial<Pick<Appointment, 'startsAt' | 'endsAt' | 'staffId' | 'status' | 'notes'>> = {}
    const staffId = body.staffId
    if (staffId) await findOwned(Staff, actor.tenantId, staffId, 'Profesional', { transaction })
    if (staffId !== undefined) changes.staffId = staffId
    if (body.startsAt !== undefined) {
      const duration = (row.endsAt.getTime() - row.startsAt.getTime()) / 60_000
      Object.assign(changes, { startsAt: body.startsAt, endsAt: endOf(body.startsAt, body.endsAt, duration) })
    }
    if (status) changes.status = status
    if (body.notes !== undefined) changes.notes = body.notes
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

/**
 * POST /api/agenda/appointments/:id/approve | /reject — cita «por aprobar» que agendó la IA. Se
 * avisa al cliente por WhatsApp (al rechazar, con otros horarios libres).
 */
export const approveAppointment = (req: Request, res: Response) => decide(req, res, true)
export const rejectAppointment = (req: Request, res: Response) => decide(req, res, false)

async function decide(req: Request, res: Response, approve: boolean): Promise<void> {
  const actor = tenantActor(req)
  const appointment = await auditedWrite(req, async (transaction) => {
    const settled = await settleApproval(actor.tenantId, String(req.params.id), approve, transaction)
    if (!settled) throw new HttpError(409, 'Esa cita ya no está por aprobar')
    return { result: settled, entry: entry(actor, approve ? 'agenda.appointment.approve' : 'agenda.appointment.reject', 'appointment', settled.id) }
  })
  res.json({ notified: await notifyApproval(appointment, approve) })
}
