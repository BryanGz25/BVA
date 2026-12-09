import type { Request, Response } from 'express'
import { Op, type Transaction, type WhereOptions } from 'sequelize'
import { SuperAdmin, SupportMessage, SupportTicket, Tenant, User } from '../models/index.js'
import type { TicketStatus } from '../models/support.js'
import { defined, validated, validatedQuery } from '../middlewares/validateRequest.js'
import { readSetting } from '../services/platformSettings.js'
import { authorNames, notifyReply, ticketDue, ticketNumber } from '../services/supportTickets.js'
import { audited } from '../utils/audit.js'
import { HttpError } from '../utils/httpError.js'
import { escapeLike } from '../utils/sanitize.js'
import type { adminReplySchema, adminTicketChangesSchema, adminTicketListSchema } from '../validators/supportTickets.js'

const INCLUDE = [
  { model: Tenant, attributes: ['id', 'name', 'slug'] },
  { model: User, as: 'requester', attributes: ['id', 'fullName', 'email'] },
  { model: SuperAdmin, as: 'assignee', attributes: ['id', 'fullName'] },
]

async function findTicket(id: unknown, transaction?: Transaction) {
  const ticket = await SupportTicket.findByPk(String(id), { include: INCLUDE, transaction })
  if (!ticket) throw new HttpError(404, 'Ticket no encontrado')
  return ticket
}

function view(ticket: SupportTicket, hours: number, now = new Date()) {
  const tenant = ticket.get('Tenant') as Tenant | null
  const requester = ticket.get('requester') as User | null
  const assignee = ticket.get('assignee') as SuperAdmin | null
  return {
    id: String(ticket.id),
    number: ticketNumber(ticket.id),
    subject: ticket.subject,
    category: ticket.category,
    priority: ticket.priority,
    status: ticket.status,
    tenant: tenant ? { id: String(tenant.id), name: tenant.name, slug: tenant.slug } : null,
    requester: requester ? { name: requester.fullName, email: requester.email } : null,
    assignee: assignee ? { id: String(assignee.id), name: assignee.fullName } : null,
    lastMessageAt: ticket.lastMessageAt,
    firstResponseAt: ticket.firstResponseAt ?? null,
    resolvedAt: ticket.resolvedAt ?? null,
    createdAt: ticket.createdAt,
    ...ticketDue(ticket, hours, now),
  }
}

/** Tiempo vencido para la consulta de atrasados: lo que espera a BVA desde antes de este momento. */
const overdueSince = (hours: number) => new Date(Date.now() - hours * 3_600_000)

/** GET /api/admin/support/tickets — bandeja con filtros y conteos por estado. */
export async function listTickets(req: Request, res: Response): Promise<void> {
  const { status, priority, tenantId, assignedTo, q, limit, offset, page } = validatedQuery<typeof adminTicketListSchema>(res)
  const { firstResponseHours } = await readSetting('support')
  const number = q?.replace(/^#/, '')
  const where: WhereOptions = {
    ...(status === 'active' ? { status: { [Op.in]: ['open', 'pending'] } } : status ? { status } : {}),
    ...(priority ? { priority } : {}),
    ...(tenantId ? { tenantId } : {}),
    ...(assignedTo === 'me' ? { assignedTo: req.user!.id } : assignedTo === 'none' ? { assignedTo: null } : assignedTo ? { assignedTo } : {}),
    ...(q
      ? { [Op.or]: [{ subject: { [Op.like]: `%${escapeLike(q)}%` } }, ...(number && /^\d{1,18}$/.test(number) ? [{ id: number.replace(/^0+/, '') || '0' }] : [])] }
      : {}),
  }
  const { rows, count } = await SupportTicket.findAndCountAll({ where, include: INCLUDE, order: [['lastMessageAt', 'DESC'], ['id', 'DESC']], limit, offset, distinct: true })
  const [byStatus, overdue, unassigned, mine] = await Promise.all([
    SupportTicket.count({ group: ['status'] }) as unknown as Promise<{ status: TicketStatus; count: number }[]>,
    SupportTicket.count({ where: { status: 'open', awaitingSince: { [Op.lte]: overdueSince(firstResponseHours) } } }),
    SupportTicket.count({ where: { status: { [Op.in]: ['open', 'pending'] }, assignedTo: null } }),
    SupportTicket.count({ where: { status: { [Op.in]: ['open', 'pending'] }, assignedTo: req.user!.id } }),
  ])
  const counts = Object.fromEntries(byStatus.map((row) => [row.status, Number(row.count)]))
  const now = new Date()
  res.json({
    items: rows.map((ticket) => view(ticket, firstResponseHours, now)),
    total: count, page, limit,
    counts: { open: counts.open ?? 0, pending: counts.pending ?? 0, resolved: counts.resolved ?? 0, closed: counts.closed ?? 0, overdue, unassigned, mine },
    firstResponseHours,
  })
}

/** GET /api/admin/support/tickets/:id — el ticket con todo el hilo, notas internas incluidas. */
export async function getTicket(req: Request, res: Response): Promise<void> {
  const ticket = await findTicket(req.params.id)
  const { firstResponseHours } = await readSetting('support')
  const messages = await SupportMessage.findAll({ where: { ticketId: ticket.id }, order: [['id', 'ASC']] })
  const nameOf = await authorNames(messages, ticket.tenantId)
  res.json({
    ticket: view(ticket, firstResponseHours),
    messages: messages.map((m) => ({
      id: String(m.id),
      author: m.authorType,
      authorName: nameOf(m),
      internal: m.internal,
      body: m.body,
      createdAt: m.createdAt,
    })),
  })
}

/** Lo que cambia junto con el estado: el plazo corre solo mientras el ticket espera a BVA. */
function statusFields(ticket: SupportTicket, status: TicketStatus, now: Date) {
  if (status === 'open') return { status, awaitingSince: ticket.status === 'open' ? ticket.awaitingSince : now, resolvedAt: null }
  if (status === 'resolved' || status === 'closed') return { status, awaitingSince: null, resolvedAt: ticket.resolvedAt ?? now }
  return { status, awaitingSince: null, resolvedAt: null }
}

async function activeAdmin(id: string, transaction: Transaction) {
  const admin = await SuperAdmin.findByPk(id, { transaction })
  if (!admin || admin.status !== 'active') throw new HttpError(404, 'Responsable no encontrado')
  return admin
}

/** PATCH /api/admin/support/tickets/:id { status?, priority?, assignedTo? } */
export async function updateTicket(req: Request, res: Response): Promise<void> {
  const changes = defined(validated<typeof adminTicketChangesSchema>(res))
  const id = await audited(req, async (transaction) => {
    const ticket = await SupportTicket.findByPk(String(req.params.id), { transaction, lock: transaction.LOCK.UPDATE })
    if (!ticket) throw new HttpError(404, 'Ticket no encontrado')
    if (changes.assignedTo) await activeAdmin(changes.assignedTo, transaction)
    const before = { status: ticket.status, priority: ticket.priority, assignedTo: ticket.assignedTo }
    await ticket.update(
      {
        ...(changes.priority ? { priority: changes.priority } : {}),
        ...('assignedTo' in changes ? { assignedTo: changes.assignedTo ?? null } : {}),
        ...(changes.status && changes.status !== ticket.status ? statusFields(ticket, changes.status, new Date()) : {}),
      },
      { transaction },
    )
    return { result: ticket.id, entry: { action: 'support.ticket.update', tenantId: ticket.tenantId, entityType: 'support_ticket', entityId: ticket.id, metadata: { before, changes } } }
  })
  const { firstResponseHours } = await readSetting('support')
  res.json({ ticket: view(await findTicket(id), firstResponseHours) })
}

/**
 * POST /api/admin/support/tickets/:id/messages { body, internal?, status? }
 * Una respuesta le llega por correo a quien abrió el ticket y lo deja esperando a la empresa (o en
 * el estado que se indique). Si nadie lo tenía, queda a cargo de quien responde. Una nota interna
 * solo la ve el equipo de BVA y no cambia nada más.
 */
export async function replyTicket(req: Request, res: Response): Promise<void> {
  const { body, internal, status } = validated<typeof adminReplySchema>(res)
  const id = await audited(req, async (transaction) => {
    const ticket = await SupportTicket.findByPk(String(req.params.id), { transaction, lock: transaction.LOCK.UPDATE })
    if (!ticket) throw new HttpError(404, 'Ticket no encontrado')
    if (ticket.status === 'closed' && !internal) throw new HttpError(409, 'El ticket está cerrado: reábralo para responder')
    const message = await SupportMessage.create({ ticketId: ticket.id, authorType: 'admin', authorId: req.user!.id, body, internal }, { transaction })
    if (!internal) {
      const now = new Date()
      await ticket.update(
        { ...statusFields(ticket, status ?? 'pending', now), lastMessageAt: now, firstResponseAt: ticket.firstResponseAt ?? now, assignedTo: ticket.assignedTo ?? req.user!.id },
        { transaction },
      )
    }
    return { result: ticket.id, entry: { action: internal ? 'support.ticket.note' : 'support.ticket.reply', tenantId: ticket.tenantId, entityType: 'support_ticket', entityId: ticket.id, metadata: { messageId: message.id, status: internal ? undefined : (status ?? 'pending') } } }
  })
  const ticket = await findTicket(id)
  const requester = ticket.get('requester') as User | null
  const tenant = ticket.get('Tenant') as Tenant | null
  const emailed = !internal && requester && !requester.email.endsWith('@anonimo.invalid')
    ? await notifyReply({ ticket, tenantName: tenant?.name ?? '', requesterName: requester.fullName, requesterEmail: requester.email }, body, ticket.status === 'resolved')
    : false
  const { firstResponseHours } = await readSetting('support')
  res.status(201).json({ ticket: view(ticket, firstResponseHours), emailed })
}

/** GET /api/admin/support/assignees — quienes pueden atender tickets (dueños y soporte activos). */
export async function listAssignees(_req: Request, res: Response): Promise<void> {
  const admins = await SuperAdmin.findAll({ where: { status: 'active', adminRole: { [Op.in]: ['owner', 'support'] } }, attributes: ['id', 'fullName'], order: [['fullName', 'ASC']] })
  res.json({ assignees: admins.map((admin) => ({ id: String(admin.id), name: admin.fullName })) })
}
