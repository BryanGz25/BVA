import type { Request, Response } from 'express'
import { Service, Staff } from '../models/serviceModule.js'
import { findOwned } from '../services/ownedRecords.js'
import { decimal, auditedWrite, entry, personal, tenantActor, type TenantActor } from '../utils/tenantData.js'
import { defined, validated } from '../middlewares/validateRequest.js'
import type { newServiceSchema, newStaffSchema, serviceChangesSchema, staffChangesSchema } from '../validators/agenda.js'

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
  // El salario solo lo ven quienes administran (owner y admin).
  ...(actor.role === 'owner' || actor.role === 'admin' ? { monthlySalary: s.monthlySalary ?? null, hiredOn: s.hiredOn ?? null } : {}),
  email: personal(actor, s.email ?? null),
  phone: personal(actor, s.phone ?? null),
  isActive: s.isActive,
})

/** GET /api/agenda/services */
export async function listServices(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const rows = await Service.findAll({ where: { tenantId: actor.tenantId }, order: [['name', 'ASC']], limit: 200 })
  res.json({ items: rows.map(serviceView) })
}

/** POST /api/agenda/services — catálogo: solo owner o admin. */
export async function createService(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const data = defined(validated<typeof newServiceSchema>(res))
  const row = await auditedWrite(req, async (transaction) => {
    const created = await Service.create({ ...data, name: data.name!, durationMin: data.durationMin!, price: data.price!, tenantId: actor.tenantId }, { transaction })
    return { result: created, entry: entry(actor, 'agenda.service.create', 'service', created.id) }
  }, 'Ya hay un servicio con ese nombre')
  res.status(201).json({ service: serviceView(row) })
}

/** PATCH /api/agenda/services/:id */
export async function updateService(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const data = defined(validated<typeof serviceChangesSchema>(res))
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
  const data = defined(validated<typeof newStaffSchema>(res))
  const row = await auditedWrite(req, async (transaction) => {
    const created = await Staff.create({ ...data, fullName: data.fullName!, tenantId: actor.tenantId }, { transaction })
    return { result: created, entry: entry(actor, 'agenda.staff.create', 'staff', created.id) }
  })
  res.status(201).json({ staff: staffView(actor, row) })
}

/** PATCH /api/agenda/staff/:id */
export async function updateStaff(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const data = defined(validated<typeof staffChangesSchema>(res))
  const row = await auditedWrite(req, async (transaction) => {
    const staff = await findOwned(Staff, actor.tenantId, req.params.id, 'Profesional', { transaction })
    await staff.update(data, { transaction })
    return { result: staff, entry: entry(actor, 'agenda.staff.update', 'staff', staff.id, { fields: Object.keys(data) }) }
  })
  res.json({ staff: staffView(actor, row) })
}
