import { Dispatch } from '../models/logistics.js'
import { Op, type FindOptions } from 'sequelize'
import { Customer, Lead } from '../models/crm.js'
import { Appointment, Staff } from '../models/serviceModule.js'
import { Booking } from '../models/tourism.js'
import { Order } from '../models/commerce.js'
import { HttpError } from '../utils/httpError.js'
import { User } from '../models/User.js'
import { phoneValue, refId, type TenantActor } from '../utils/tenantData.js'

export const leadScope = (actor: TenantActor) => ({
  tenantId: actor.tenantId,
  ...(actor.role === 'agent' ? { assignedTo: actor.userId } : {}),
})

/** Clientes creados por el colaborador o vinculados a registros bajo su responsabilidad. */
export async function customerScope(actor: TenantActor) {
  if (actor.role !== 'agent') return { tenantId: actor.tenantId }
  const assigned = leadScope(actor)
  const staff = await Staff.findAll({ where: { tenantId: actor.tenantId, userId: actor.userId }, attributes: ['id'] })
  const [leads, appointments, bookings, orders] = await Promise.all([
    Lead.findAll({ where: assigned, attributes: ['customerId'] }),
    Appointment.findAll({ where: { tenantId: actor.tenantId, [Op.or]: [{ assignedTo: actor.userId }, { staffId: { [Op.in]: staff.map((s) => s.id) } }] }, attributes: ['customerId'] }),
    Booking.findAll({ where: assigned, attributes: ['customerId'] }),
    Order.findAll({ where: assigned, attributes: ['customerId'] }),
  ])
  const ids = [...new Set([...leads, ...appointments, ...bookings, ...orders].flatMap((row) => row.customerId == null ? [] : [row.customerId]))]
  return { tenantId: actor.tenantId, [Op.or]: [{ createdBy: actor.userId }, { id: { [Op.in]: ids } }] }
}

export async function scopedCustomer(actor: TenantActor, id: unknown, options: FindOptions = {}) {
  const row = await Customer.findOne({ ...options, where: { [Op.and]: [await customerScope(actor), { id: refId(id, 'Cliente') }] } })
  if (!row) throw new HttpError(404, 'Cliente: no encontrado')
  return row
}

export async function scopedLead(actor: TenantActor, id: unknown, options: FindOptions = {}) {
  const row = await Lead.findOne({ ...options, where: { ...leadScope(actor), id: refId(id, 'Prospecto') } })
  if (!row) throw new HttpError(404, 'Prospecto: no encontrado')
  return row
}

export const dispatchScope = leadScope

export async function scopedDispatch(actor: TenantActor, id: unknown, options: FindOptions = {}) {
  const row = await Dispatch.findOne({ ...options, where: { ...dispatchScope(actor), id: refId(id, 'Despacho') } })
  if (!row) throw new HttpError(404, 'Despacho: no encontrado')
  return row
}

/**
 * Responsable de un prospecto: un usuario activo de la misma empresa. Un colaborador solo puede
 * asignarse a sí mismo. Recibe el id ya validado por el esquema (o null para quitarlo).
 */
export async function checkAssignee(actor: TenantActor, id: string | null | undefined): Promise<string | null | undefined> {
  if (id === undefined || id === null) return id
  if (!actor.canManage && id !== String(actor.userId)) throw new HttpError(403, 'Solo puede asignarse prospectos a usted')
  const user = await User.findOne({ where: { id, tenantId: actor.tenantId, status: 'active' }, attributes: ['id'] })
  if (!user) throw new HttpError(400, 'Responsable: no es un usuario activo de su empresa')
  return id
}

/** El teléfono de una solicitud pública puede venir en cualquier formato: si no es válido, se omite. */
export function tolerantPhone(value: string | null | undefined): string | null {
  try {
    return phoneValue(value ?? undefined) ?? null
  } catch {
    return null
  }
}
