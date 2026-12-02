import type { Request, Response } from 'express'
import { Op, type Transaction } from 'sequelize'
import { Customer, Lead } from '../models/crm.js'
import { ClientRequest } from '../models/platform.js'
import { User } from '../models/User.js'
import { findOwned } from '../services/ownedRecords.js'
import { csvLabel, sendCsv } from '../utils/csv.js'
import { HttpError } from '../utils/httpError.js'
import {
  decimal, auditedWrite, entry, listParams, maskName, moneyValue, optionalEmail, optionalRefId, paged, personal, phoneValue, rangeWhere,
  searchWhere, tenantActor, type TenantActor,
} from '../utils/tenantData.js'
import { bodyOf, oneOf, optionalText, pick, text } from '../utils/validate.js'
import { customerView } from './crmCustomerController.js'

const STATUSES = ['new', 'contacted', 'qualified', 'won', 'lost'] as const
const SOURCES = ['web', 'whatsapp', 'facebook', 'instagram', 'referral', 'other'] as const
const FIELDS = ['fullName', 'email', 'phone', 'source', 'status', 'estimatedValue', 'notes', 'assignedTo'] as const
const OPEN = ['new', 'contacted', 'qualified'] as const

const leadView = (actor: TenantActor, l: Lead) => ({
  id: l.id,
  fullName: actor.seesPersonal ? l.fullName : maskName(l.fullName),
  email: personal(actor, l.email ?? null),
  phone: personal(actor, l.phone ?? null),
  source: l.source,
  status: l.status,
  estimatedValue: l.estimatedValue == null ? null : decimal(l.estimatedValue),
  notes: personal(actor, l.notes ?? null),
  assignedTo: l.assignedTo ?? null,
  customerId: l.customerId ?? null,
  createdAt: l.createdAt,
})

/** El responsable debe ser un usuario activo de la misma empresa; un colaborador solo se asigna a sí mismo. */
async function parseAssignee(actor: TenantActor, value: unknown): Promise<string | null | undefined> {
  const id = optionalRefId(value, 'Responsable')
  if (id === undefined || id === null) return id
  if (!actor.canManage && id !== String(actor.userId)) throw new HttpError(403, 'Solo puede asignarse prospectos a usted')
  const user = await User.findOne({ where: { id, tenantId: actor.tenantId, status: 'active' } })
  if (!user) throw new HttpError(400, 'Responsable: no es un usuario activo de su empresa')
  return id
}

async function parseLead(actor: TenantActor, raw: Record<string, unknown>, creating: boolean) {
  const body = pick(raw, FIELDS)
  const data: Partial<Pick<Lead, 'fullName' | 'email' | 'phone' | 'source' | 'status' | 'estimatedValue' | 'notes' | 'assignedTo'>> = {}
  if (creating || body.fullName !== undefined) data.fullName = text(body.fullName, 'Nombre', 150)
  if (body.email !== undefined) data.email = optionalEmail(body.email) ?? null
  if (body.phone !== undefined) data.phone = phoneValue(body.phone) ?? null
  if (body.source !== undefined) data.source = oneOf(body.source, SOURCES, 'Origen')
  if (body.status !== undefined) data.status = oneOf(body.status, STATUSES, 'Estado')
  if (body.estimatedValue !== undefined) {
    data.estimatedValue = body.estimatedValue === null || body.estimatedValue === '' ? null : moneyValue(body.estimatedValue, 'Valor estimado')
  }
  if (body.notes !== undefined) data.notes = optionalText(body.notes, 'Notas', 2000) ?? null
  const assignee = await parseAssignee(actor, body.assignedTo)
  if (assignee !== undefined) data.assignedTo = assignee
  else if (creating && !actor.canManage) data.assignedTo = actor.userId
  return data
}

/** Un colaborador edita solo sus prospectos o los que no tienen responsable (matriz: «propias»). */
function assertCanEdit(actor: TenantActor, lead: Lead) {
  if (actor.canManage) return
  if (lead.assignedTo != null && String(lead.assignedTo) !== String(actor.userId)) {
    throw new HttpError(403, 'Este prospecto está asignado a otra persona')
  }
}

/** GET /api/crm/leads?q=&status=&from=&to=&page=&format=csv */
export async function listLeads(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const p = listParams(req, STATUSES)
  const where = {
    tenantId: actor.tenantId,
    ...(p.status ? { status: p.status } : {}),
    ...rangeWhere('createdAt', p.from, p.to),
    ...searchWhere(p.q, actor.seesPersonal ? ['fullName', 'email', 'phone'] : ['fullName']),
  }
  const { rows, count } = await Lead.findAndCountAll({ where, order: [['createdAt', 'DESC']], limit: p.limit, offset: p.offset })
  const items = rows.map((l) => leadView(actor, l))
  if (p.csv) {
    return sendCsv(req, res, 'prospectos', [
      { label: 'Nombre', value: (l) => l.fullName },
      { label: 'Correo', value: (l) => l.email },
      { label: 'Teléfono', value: (l) => l.phone },
      { label: 'Origen', value: (l) => csvLabel(l.source) },
      { label: 'Estado', value: (l) => csvLabel(l.status) },
      { label: 'Valor estimado', value: (l) => l.estimatedValue },
      { label: 'Alta', value: (l) => l.createdAt },
    ], items)
  }
  res.json(paged(items, count, p.page, p.limit))
}

/** GET /api/crm/leads/funnel — embudo: cuántos prospectos y cuánto valor hay en cada estado. */
export async function leadFunnel(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const stages = await Promise.all(
    STATUSES.map(async (status) => {
      const where = { tenantId: actor.tenantId, status }
      const [count, value] = await Promise.all([Lead.count({ where }), Lead.sum('estimatedValue', { where })])
      return { status, count, value: Number(value ?? 0).toFixed(2) }
    }),
  )
  res.json({ stages })
}

/** POST /api/crm/leads */
export async function createLead(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const data = await parseLead(actor, bodyOf(req), true)
  const created = await auditedWrite(req, async (transaction) => {
    const row = await Lead.create({ ...data, fullName: data.fullName!, tenantId: actor.tenantId }, { transaction })
    return { result: row, entry: entry(actor, 'crm.lead.create', 'lead', row.id, { status: row.status }) }
  })
  res.status(201).json({ lead: leadView(actor, created) })
}

/** PATCH /api/crm/leads/:id — editar o mover en el embudo. */
export async function updateLead(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const data = await parseLead(actor, bodyOf(req), false)
  const updated = await auditedWrite(req, async (transaction) => {
    const row = await findOwned(Lead, actor.tenantId, req.params.id, 'Prospecto', { transaction, lock: transaction.LOCK.UPDATE })
    assertCanEdit(actor, row)
    const before = row.status
    await row.update(data, { transaction })
    return { result: row, entry: entry(actor, 'crm.lead.update', 'lead', row.id, { fields: Object.keys(data), from: before, to: row.status }) }
  })
  res.json({ lead: leadView(actor, updated) })
}

/** DELETE /api/crm/leads/:id — solo owner o admin. */
export async function deleteLead(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  await auditedWrite(req, async (transaction) => {
    const row = await findOwned(Lead, actor.tenantId, req.params.id, 'Prospecto', { transaction })
    await row.destroy({ transaction })
    return { result: null, entry: entry(actor, 'crm.lead.delete', 'lead', row.id) }
  })
  res.status(204).end()
}

/** El teléfono de una solicitud pública puede venir en cualquier formato: si no es válido, se omite. */
function tolerantPhone(value: string | null | undefined): string | null {
  try {
    return phoneValue(value ?? undefined) ?? null
  } catch {
    return null
  }
}

/** Cliente de la empresa con ese correo o teléfono, o uno nuevo. */
async function customerFor(actor: TenantActor, data: { fullName: string; email: string | null; phone: string | null }, source: Customer['source'], transaction: Transaction) {
  const contact = [...(data.email ? [{ email: data.email }] : []), ...(data.phone ? [{ phone: data.phone }] : [])]
  const existing = contact.length ? await Customer.findOne({ where: { tenantId: actor.tenantId, [Op.or]: contact }, transaction }) : null
  if (existing) return { customer: existing, reused: true }
  return { customer: await Customer.create({ tenantId: actor.tenantId, ...data, source }, { transaction }), reused: false }
}

/** POST /api/crm/leads/:id/convert — el prospecto ganado pasa a ser cliente. */
export async function convertLead(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const result = await auditedWrite(req, async (transaction) => {
    const lead = await findOwned(Lead, actor.tenantId, req.params.id, 'Prospecto', { transaction, lock: transaction.LOCK.UPDATE })
    assertCanEdit(actor, lead)
    if (lead.customerId) throw new HttpError(409, 'Este prospecto ya es cliente')
    const source = lead.source === 'whatsapp' || lead.source === 'referral' || lead.source === 'web' ? lead.source : 'other'
    const { customer, reused } = await customerFor(actor, { fullName: lead.fullName, email: lead.email ?? null, phone: lead.phone ?? null }, source, transaction)
    await lead.update({ customerId: customer.id, status: 'won' }, { transaction })
    return {
      result: { lead, customer, reused },
      entry: entry(actor, 'crm.lead.convert', 'lead', lead.id, { customerId: customer.id, reused }),
    }
  })
  res.json({ lead: leadView(actor, result.lead), customer: customerView(actor, result.customer), reused: result.reused })
}

/**
 * POST /api/crm/requests/:id/convert { as: 'customer' | 'lead' } — una solicitud que dejó alguien
 * en la página de la empresa pasa al CRM. Solo solicitudes de la propia empresa.
 */
export async function convertRequest(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const as = oneOf(bodyOf(req).as, ['customer', 'lead'] as const, 'Convertir en')
  const result = await auditedWrite(req, async (transaction) => {
    const request = await findOwned(ClientRequest, actor.tenantId, req.params.id, 'Solicitud', { transaction, lock: transaction.LOCK.UPDATE })
    const contact = { fullName: request.name.slice(0, 150), email: request.email.toLowerCase(), phone: tolerantPhone(request.phone) }
    let payload: { customer?: Customer; lead?: Lead; reused: boolean }
    if (as === 'customer') {
      payload = await customerFor(actor, contact, 'web', transaction)
    } else {
      const open = await Lead.findOne({ where: { tenantId: actor.tenantId, email: contact.email, status: [...OPEN] }, transaction })
      if (open) throw new HttpError(409, 'Ya hay un prospecto abierto con ese correo')
      const lead = await Lead.create(
        { tenantId: actor.tenantId, ...contact, source: 'web', notes: request.message ?? null, assignedTo: actor.canManage ? null : actor.userId },
        { transaction },
      )
      payload = { lead, reused: false }
    }
    if (request.status === 'new') await request.update({ status: 'in_progress' }, { transaction })
    const target = payload.customer ?? payload.lead!
    return {
      result: payload,
      entry: entry(actor, 'crm.request.convert', 'client_request', request.id, { as, targetId: target.id, reused: payload.reused }),
    }
  })
  res.status(result.reused ? 200 : 201).json({
    customer: result.customer ? customerView(actor, result.customer) : null,
    lead: result.lead ? leadView(actor, result.lead) : null,
    reused: result.reused,
  })
}
