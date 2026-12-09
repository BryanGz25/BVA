/**
 * Tickets de soporte: plazo de respuesta y correos de aviso. Los correos nunca frenan la acción:
 * el ticket o la respuesta ya quedaron guardados aunque el correo falle.
 */
import { Op } from 'sequelize'
import { SuperAdmin } from '../models/SuperAdmin.js'
import { User } from '../models/User.js'
import type { Id } from '../models/shared.js'
import type { SupportMessage, SupportTicket, TicketCategory } from '../models/support.js'
import { appUrl, sendMail } from './mailer.js'
import { renderMail } from './mailTemplates.js'

const HOUR = 3_600_000

export const CATEGORY_LABELS: Record<TicketCategory, string> = {
  technical: 'Problema técnico',
  billing: 'Cobros y facturas',
  account: 'Cuenta y accesos',
  feature: 'Idea o mejora',
  other: 'Otro tema',
}

/** Cuándo vence la respuesta de BVA. Solo corre mientras el ticket espera a BVA (estado open). */
export function ticketDue(ticket: Pick<SupportTicket, 'status' | 'awaitingSince'>, hours: number, now = new Date()) {
  if (ticket.status !== 'open' || !ticket.awaitingSince) return { dueAt: null, overdue: false }
  const dueAt = new Date(new Date(ticket.awaitingSince).getTime() + hours * HOUR)
  return { dueAt, overdue: dueAt.getTime() <= now.getTime() }
}

/** Número visible del ticket: #000123. */
export const ticketNumber = (id: unknown) => `#${String(id).padStart(6, '0')}`

type TicketMail = { ticket: Pick<SupportTicket, 'id' | 'subject' | 'category'>; tenantName: string; requesterName: string; requesterEmail: string }

/** Aviso al equipo de BVA de un ticket nuevo. */
export function notifyNewTicket(to: string, { ticket, tenantName, requesterName, requesterEmail }: TicketMail, body: string) {
  return sendMail({
    to,
    subject: `Ticket nuevo ${ticketNumber(ticket.id)}: ${ticket.subject}`,
    ...renderMail({
      title: 'Ticket de soporte nuevo',
      paragraphs: [`${requesterName} (${tenantName}) abrió un ticket.`, body],
      details: [['Empresa', tenantName], ['Persona', `${requesterName} · ${requesterEmail}`], ['Tema', CATEGORY_LABELS[ticket.category]]],
      action: { label: 'Abrir en el panel de BVA', url: `${appUrl}/admin/soporte/${ticket.id}` },
      footer: 'Aviso automático del panel de BVA.',
    }),
  })
}

/** Respuesta de BVA a la persona que abrió el ticket. */
export function notifyReply({ ticket, tenantName, requesterName, requesterEmail }: TicketMail, body: string, resolved: boolean) {
  return sendMail({
    to: requesterEmail,
    subject: `Re: ${ticket.subject} (${ticketNumber(ticket.id)})`,
    ...renderMail({
      title: resolved ? 'Dimos por resuelto su ticket' : 'Le respondimos su ticket',
      greeting: `Hola, ${requesterName.split(' ')[0]}:`,
      paragraphs: [body, ...(resolved ? ['Si algo sigue sin funcionar, responda desde su panel y lo reabrimos.'] : [])],
      details: [['Ticket', `${ticketNumber(ticket.id)} · ${ticket.subject}`], ['Empresa', tenantName]],
      action: { label: 'Ver el ticket en su panel', url: `${appUrl}/panel?tab=soporte` },
      closing: ['Equipo de soporte de BVA'],
    }),
  })
}

/** Nombre de quien escribió cada mensaje («user:12», «admin:3»). Los usuarios, solo de esa empresa. */
export async function authorNames(messages: readonly SupportMessage[], tenantId: Id): Promise<(message: SupportMessage) => string | null> {
  const ids = (kind: SupportMessage['authorType']) => [...new Set(messages.filter((m) => m.authorType === kind).map((m) => String(m.authorId)))]
  const [users, admins] = await Promise.all([
    User.findAll({ where: { id: { [Op.in]: ids('user') }, tenantId }, attributes: ['id', 'fullName'] }),
    SuperAdmin.findAll({ where: { id: { [Op.in]: ids('admin') } }, attributes: ['id', 'fullName'] }),
  ])
  const names = new Map<string, string>([...users.map((u) => [`user:${u.id}`, u.fullName] as const), ...admins.map((a) => [`admin:${a.id}`, a.fullName] as const)])
  return (message) => names.get(`${message.authorType}:${message.authorId}`) ?? null
}
