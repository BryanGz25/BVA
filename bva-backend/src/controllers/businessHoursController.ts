import type { Request, Response } from 'express'
import { Op } from 'sequelize'
import { AgendaSettings, agendaRules, BusinessClosure, BusinessHours } from '../models/agenda.js'
import { Staff } from '../models/serviceModule.js'
import { findOwned } from '../services/ownedRecords.js'
import { addDays, auditedWrite, entry, tenantActor, todayIn } from '../utils/tenantData.js'
import { validated } from '../middlewares/validateRequest.js'
import { Tenant } from '../models/index.js'
import type { agendaSettingsSchema, closureSchema, hoursSchema } from '../validators/agenda.js'

const hoursView = (h: BusinessHours) => ({ id: String(h.id), staffId: h.staffId ? String(h.staffId) : null, weekday: h.weekday, opensAt: h.opensAt, closesAt: h.closesAt })
const closureView = (c: BusinessClosure) => ({ id: String(c.id), staffId: c.staffId ? String(c.staffId) : null, fromDate: c.fromDate, toDate: c.toDate, reason: c.reason ?? null })

/** GET /api/agenda/hours — horario (empresa y profesionales) y cierres desde hace 30 días. */
export async function getBusinessHours(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const tenant = await Tenant.findByPk(actor.tenantId, { attributes: ['id', 'timezone'] })
  const timezone = tenant?.timezone ?? 'America/Costa_Rica'
  const [hours, closures] = await Promise.all([
    BusinessHours.findAll({ where: { tenantId: actor.tenantId }, order: [['weekday', 'ASC'], ['opensAt', 'ASC']] }),
    BusinessClosure.findAll({ where: { tenantId: actor.tenantId, toDate: { [Op.gte]: addDays(todayIn(timezone), -30) } }, order: [['fromDate', 'ASC']], limit: 200 }),
  ])
  res.json({ timezone, configured: hours.length > 0, hours: hours.map(hoursView), closures: closures.map(closureView), settings: await agendaRules(actor.tenantId) })
}

/** PUT /api/agenda/settings — aprobación, plazo para mover o cancelar y topes del bot. */
export async function setAgendaSettings(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const data = validated<typeof agendaSettingsSchema>(res)
  await auditedWrite(req, async (transaction) => {
    const current = await AgendaSettings.findOne({ where: { tenantId: actor.tenantId }, transaction, lock: transaction.LOCK.UPDATE })
    if (current) await current.update({ ...data, updatedBy: actor.userId }, { transaction })
    else await AgendaSettings.create({ ...data, tenantId: actor.tenantId, updatedBy: actor.userId }, { transaction })
    return { result: null, entry: entry(actor, 'agenda.settings.set', 'tenant', actor.tenantId, data) }
  })
  res.json({ settings: await agendaRules(actor.tenantId) })
}

/** PUT /api/agenda/hours — reemplaza todas las franjas de la empresa o de un profesional. */
export async function setBusinessHours(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const { staffId, days } = validated<typeof hoursSchema>(res)
  const rows = await auditedWrite(req, async (transaction) => {
    if (staffId) await findOwned(Staff, actor.tenantId, staffId, 'Profesional', { transaction })
    await BusinessHours.destroy({ where: { tenantId: actor.tenantId, staffId }, transaction })
    const created = await BusinessHours.bulkCreate(days.map((d) => ({ ...d, tenantId: actor.tenantId, staffId })), { transaction })
    return { result: created, entry: entry(actor, 'agenda.hours.set', 'staff', staffId ?? actor.tenantId, { scope: staffId ? 'staff' : 'company', ranges: days.length }) }
  })
  res.json({ hours: rows.map(hoursView) })
}

/** POST /api/agenda/closures — día o días cerrados. */
export async function createClosure(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const data = validated<typeof closureSchema>(res)
  const row = await auditedWrite(req, async (transaction) => {
    if (data.staffId) await findOwned(Staff, actor.tenantId, data.staffId, 'Profesional', { transaction })
    const created = await BusinessClosure.create({ ...data, reason: data.reason ?? null, tenantId: actor.tenantId }, { transaction })
    return { result: created, entry: entry(actor, 'agenda.closure.create', 'business_closure', created.id) }
  })
  res.status(201).json({ closure: closureView(row) })
}

/** DELETE /api/agenda/closures/:id */
export async function deleteClosure(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  await auditedWrite(req, async (transaction) => {
    const closure = await findOwned(BusinessClosure, actor.tenantId, req.params.id, 'Cierre', { transaction })
    await closure.destroy({ transaction })
    return { result: null, entry: entry(actor, 'agenda.closure.delete', 'business_closure', closure.id) }
  })
  res.status(204).end()
}
