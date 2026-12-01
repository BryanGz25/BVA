import type { Request, Response } from 'express'
import { Service, Staff } from '../models/serviceModule.js'
import { findOwned } from '../services/ownedRecords.js'
import { decimal, auditedWrite, entry, moneyValue, optionalEmail, personal, phoneValue, tenantActor, type TenantActor } from '../utils/tenantData.js'
import { bodyOf, boolean, integer, optionalText, pick, text } from '../utils/validate.js'

const serviceView = (s: Service) => ({
  id: s.id,
  name: s.name,
  description: s.description ?? null,
  durationMin: s.durationMin,
  price: decimal(s.price),
  currency: s.currency,
  isActive: s.isActive,
})

const staffView = (actor: TenantActor, s: Staff) => ({
  id: s.id,
  fullName: s.fullName,
  specialty: s.specialty ?? null,
  email: personal(actor, s.email ?? null),
  phone: personal(actor, s.phone ?? null),
  isActive: s.isActive,
})

function parseService(raw: Record<string, unknown>, creating: boolean) {
  const body = pick(raw, ['name', 'description', 'durationMin', 'price', 'isActive'] as const)
  const data: Partial<Pick<Service, 'name' | 'description' | 'durationMin' | 'price' | 'isActive'>> = {}
  if (creating || body.name !== undefined) data.name = text(body.name, 'Nombre', 120)
  if (body.description !== undefined) data.description = optionalText(body.description, 'Descripción', 1000) ?? null
  if (creating || body.durationMin !== undefined) data.durationMin = integer(body.durationMin, 'Duración (minutos)', 5, 1440)
  if (creating || body.price !== undefined) data.price = moneyValue(body.price, 'Precio')
  if (body.isActive !== undefined) data.isActive = boolean(body.isActive, 'Activo')
  return data
}

function parseStaff(raw: Record<string, unknown>, creating: boolean) {
  const body = pick(raw, ['fullName', 'specialty', 'email', 'phone', 'isActive'] as const)
  const data: Partial<Pick<Staff, 'fullName' | 'specialty' | 'email' | 'phone' | 'isActive'>> = {}
  if (creating || body.fullName !== undefined) data.fullName = text(body.fullName, 'Nombre', 150)
  if (body.specialty !== undefined) data.specialty = optionalText(body.specialty, 'Especialidad', 120) ?? null
  if (body.email !== undefined) data.email = optionalEmail(body.email) ?? null
  if (body.phone !== undefined) data.phone = phoneValue(body.phone) ?? null
  if (body.isActive !== undefined) data.isActive = boolean(body.isActive, 'Activo')
  return data
}

/** GET /api/agenda/services */
export async function listServices(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const rows = await Service.findAll({ where: { tenantId: actor.tenantId }, order: [['name', 'ASC']], limit: 200 })
  res.json({ items: rows.map(serviceView) })
}

/** POST /api/agenda/services — catálogo: solo owner o admin. */
export async function createService(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const data = parseService(bodyOf(req), true)
  const row = await auditedWrite(req, async (transaction) => {
    const created = await Service.create({ ...data, name: data.name!, durationMin: data.durationMin!, price: data.price!, tenantId: actor.tenantId }, { transaction })
    return { result: created, entry: entry(actor, 'agenda.service.create', 'service', created.id) }
  }, 'Ya hay un servicio con ese nombre')
  res.status(201).json({ service: serviceView(row) })
}

/** PATCH /api/agenda/services/:id */
export async function updateService(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const data = parseService(bodyOf(req), false)
  const row = await auditedWrite(req, async (transaction) => {
    const service = await findOwned(Service, actor.tenantId, req.params.id, 'Servicio', { transaction })
    await service.update(data, { transaction })
    return { result: service, entry: entry(actor, 'agenda.service.update', 'service', service.id, { fields: Object.keys(data) }) }
  }, 'Ya hay un servicio con ese nombre')
  res.json({ service: serviceView(row) })
}

/** GET /api/agenda/staff */
export async function listStaff(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const rows = await Staff.findAll({ where: { tenantId: actor.tenantId }, order: [['fullName', 'ASC']], limit: 200 })
  res.json({ items: rows.map((s) => staffView(actor, s)) })
}

/** POST /api/agenda/staff — solo owner o admin. */
export async function createStaff(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const data = parseStaff(bodyOf(req), true)
  const row = await auditedWrite(req, async (transaction) => {
    const created = await Staff.create({ ...data, fullName: data.fullName!, tenantId: actor.tenantId }, { transaction })
    return { result: created, entry: entry(actor, 'agenda.staff.create', 'staff', created.id) }
  })
  res.status(201).json({ staff: staffView(actor, row) })
}

/** PATCH /api/agenda/staff/:id */
export async function updateStaff(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const data = parseStaff(bodyOf(req), false)
  const row = await auditedWrite(req, async (transaction) => {
    const staff = await findOwned(Staff, actor.tenantId, req.params.id, 'Profesional', { transaction })
    await staff.update(data, { transaction })
    return { result: staff, entry: entry(actor, 'agenda.staff.update', 'staff', staff.id, { fields: Object.keys(data) }) }
  })
  res.json({ staff: staffView(actor, row) })
}
