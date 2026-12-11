import type { Request, Response } from 'express'
import type { Transaction, WhereOptions } from 'sequelize'
import { SupportMessage, SupportTicket, Tenant, User } from '../models/index.js'
import { validated, validatedQuery } from '../middlewares/validateRequest.js'
import { readSetting } from '../services/platformSettings.js'
import { authorNames, notifyNewTicket, ticketNumber } from '../services/supportTickets.js'
import { audited } from '../utils/audit.js'
import { HttpError } from '../utils/httpError.js'
import type { newTicketSchema, tenantReplySchema, tenantTicketChangesSchema, tenantTicketListSchema } from '../validators/supportTickets.js'

/**
 * Soporte desde el panel de la empresa. Dueño y administrador ven todos los tickets de su empresa;
 * los demás, solo los que abrieron. Las notas internas de BVA nunca salen de aquí.
 */
const seesAll = (req: Request) => req.user!.role === 'owner' || req.user!.role === 'admin'

function scope(req: Request): WhereOptions {
  return { tenantId: req.user!.tenantId!, ...(seesAll(req) ? {} : { createdBy: req.user!.id }) }
}

async function findTicket(req: Request, transaction?: Transaction) {
  const ticket = await SupportTicket.findOne({
    where: { id: String(req.params.id), ...scope(req) },
    transaction,
    ...(transaction ? { lock: transaction.LOCK.UPDATE } : {}),
  })
  if (!ticket) throw new HttpError(404, 'Ticket no encontrado')
  return ticket
}

const view = (ticket: SupportTicket, requester?: string | null) => ({
  id: String(ticket.id),
  number: ticketNumber(ticket.id),
  subject: ticket.subject,
  category: ticket.category,
  priority: ticket.priority,
  status: ticket.status,
  requesterName: requester ?? null,
  lastMessageAt: ticket.lastMessageAt,
  createdAt: ticket.createdAt,
  resolvedAt: ticket.resolvedAt ?? null,
})

/** GET /api/tenant/support/tickets?status=&page= */
export async function listMyTickets(req: Request, res: Response): Promise<void> {
  const { status, limit, offset, page } = validatedQuery<typeof tenantTicketListSchema>(res)
  const { rows, count } = await SupportTicket.findAndCountAll({
    where: { ...scope(req), ...(status ? { status } : {}) },
    include: [{ model: User, as: 'requester', attributes: ['fullName'] }],
    order: [['lastMessageAt', 'DESC'], ['id', 'DESC']],
    limit, offset,
  })
  const requesterOf = (ticket: SupportTicket) => (ticket.get('requester') as User | null)?.fullName ?? null
  res.json({ items: rows.map((ticket) => view(ticket, requesterOf(ticket))), total: count, page, limit })
}

/** POST /api/tenant/support/tickets — abre un ticket con su primer mensaje y avisa al equipo de BVA. */
export async function createTicket(req: Request, res: Response): Promise<void> {
  const { subject, category, priority, body } = validated<typeof newTicketSchema>(res)
  const tenantId = req.user!.tenantId!
  const ticket = await audited(req, async (transaction) => {
    const now = new Date()
    const created = await SupportTicket.create(
      { tenantId, createdBy: req.user!.id, subject, category, priority, lastMessageAt: now, awaitingSince: now },
      { transaction },
    )
    await SupportMessage.create({ ticketId: created.id, authorType: 'user', authorId: req.user!.id, body }, { transaction })
    return { result: created, entry: { action: 'support.ticket.create', tenantId, entityType: 'support_ticket', entityId: created.id, metadata: { category, priority } } }
  })
  const { notifyEmail } = await readSetting('support')
  if (notifyEmail) {
    const [tenant, requester] = await Promise.all([Tenant.findByPk(tenantId, { attributes: ['name'] }), User.findByPk(req.user!.id, { attributes: ['fullName', 'email'] })])
    await notifyNewTicket(notifyEmail, { ticket, tenantName: tenant?.name ?? '', requesterName: requester?.fullName ?? '', requesterEmail: requester?.email ?? '' }, body)
  }
  res.status(201).json({ ticket: view(ticket) })
}

/** GET /api/tenant/support/tickets/:id — el ticket con su hilo (sin notas internas). */
export async function getMyTicket(req: Request, res: Response): Promise<void> {
  const ticket = await findTicket(req)
  const messages = await SupportMessage.findAll({ where: { ticketId: ticket.id, internal: false }, order: [['id', 'ASC']] })
  const nameOf = await authorNames(messages, ticket.tenantId)
  res.json({
    ticket: view(ticket),
    messages: messages.map((m) => ({
      id: String(m.id),
      author: m.authorType,
      authorName: nameOf(m),
      mine: m.authorType === 'user' && String(m.authorId) === String(req.user!.id),
      body: m.body,
      createdAt: m.createdAt,
    })),
  })
}

/** POST /api/tenant/support/tickets/:id/messages — responder; un ticket resuelto se reabre. */
export async function replyMyTicket(req: Request, res: Response): Promise<void> {
  const { body } = validated<typeof tenantReplySchema>(res)
  const ticket = await audited(req, async (transaction) => {
    const found = await findTicket(req, transaction)
    if (found.status === 'closed') throw new HttpError(409, 'Este ticket está cerrado. Abra uno nuevo si necesita ayuda.')
    const now = new Date()
    const reopened = found.status !== 'open'
    await SupportMessage.create({ ticketId: found.id, authorType: 'user', authorId: req.user!.id, body }, { transaction })
    await found.update({ status: 'open', lastMessageAt: now, awaitingSince: reopened ? now : (found.awaitingSince ?? now), resolvedAt: null }, { transaction })
    return { result: found, entry: { action: 'support.ticket.reply', tenantId: found.tenantId, entityType: 'support_ticket', entityId: found.id, metadata: { reopened } } }
  })
  res.status(201).json({ ticket: view(ticket) })
}

/** PATCH /api/tenant/support/tickets/:id { status: 'resolved' } — la empresa lo da por resuelto. */
export async function resolveMyTicket(req: Request, res: Response): Promise<void> {
  const { status } = validated<typeof tenantTicketChangesSchema>(res)
  const ticket = await audited(req, async (transaction) => {
    const found = await findTicket(req, transaction)
    if (found.status === 'closed') throw new HttpError(409, 'Este ticket ya está cerrado')
    const before = found.status
    await found.update({ status, resolvedAt: new Date(), awaitingSince: null }, { transaction })
    return { result: found, entry: { action: 'support.ticket.resolve', tenantId: found.tenantId, entityType: 'support_ticket', entityId: found.id, metadata: { before } } }
  })
  res.json({ ticket: view(ticket) })
}
