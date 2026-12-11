import { getJson, patchJson, postJson } from './httpClient'
import { API_URL } from './apiBase'

/** Tickets de soporte: los de la empresa (panel) y la bandeja de BVA. La sesión viaja en la cookie. */
const withCookie = { credentials: 'include' as const }

export const TICKET_CATEGORIES = ['technical', 'billing', 'account', 'feature', 'other'] as const
export const TICKET_PRIORITIES = ['low', 'normal', 'high', 'urgent'] as const
export const TICKET_STATUSES = ['open', 'pending', 'resolved', 'closed'] as const
export type TicketCategory = (typeof TICKET_CATEGORIES)[number]
export type TicketPriority = (typeof TICKET_PRIORITIES)[number]
export type TicketStatus = (typeof TICKET_STATUSES)[number]

type Base = {
  id: string
  number: string
  subject: string
  category: TicketCategory
  priority: TicketPriority
  status: TicketStatus
  lastMessageAt: string
  createdAt: string
  resolvedAt: string | null
}
export type MyTicket = Base & { requesterName: string | null }
export type TicketMessage = { id: string; author: 'user' | 'admin'; authorName: string | null; body: string; createdAt: string }
export type Page<T> = { items: T[]; total: number; page: number; limit: number }

/* ── Panel de la empresa ── */

const tenantBase = `${API_URL}/tenant/support/tickets`
export type NewTicket = { subject: string; category: TicketCategory; priority: Exclude<TicketPriority, 'urgent'>; body: string }

export function fetchMyTickets(filters: { status?: string; page: number }, signal?: AbortSignal) {
  const query = new URLSearchParams({ page: String(filters.page), limit: '20', ...(filters.status ? { status: filters.status } : {}) })
  return getJson<Page<MyTicket>>(`${tenantBase}?${query}`, { ...withCookie, signal })
}
export const fetchMyTicket = (id: string, signal?: AbortSignal) =>
  getJson<{ ticket: MyTicket; messages: (TicketMessage & { mine: boolean })[] }>(`${tenantBase}/${encodeURIComponent(id)}`, { ...withCookie, signal })
export const openTicket = async (ticket: NewTicket) => ((await postJson(tenantBase, ticket, withCookie)) as { ticket: MyTicket }).ticket
export const replyMyTicket = (id: string, body: string) => postJson(`${tenantBase}/${encodeURIComponent(id)}/messages`, { body }, withCookie)
export const resolveMyTicket = (id: string) => patchJson(`${tenantBase}/${encodeURIComponent(id)}`, { status: 'resolved' }, withCookie)

/* ── Bandeja de BVA ── */

const adminBase = `${API_URL}/admin/support/tickets`
export type AdminTicket = Base & {
  tenant: { id: string; name: string; slug: string } | null
  requester: { name: string; email: string } | null
  assignee: { id: string; name: string } | null
  firstResponseAt: string | null
  dueAt: string | null
  overdue: boolean
}
export type TicketCounts = Record<TicketStatus, number> & { overdue: number; unassigned: number; mine: number }
export type TicketFilters = { status: string; priority: string; assignedTo: string; q: string; page: number }
export type AdminTicketMessage = TicketMessage & { internal: boolean }
export type TicketChanges = Partial<{ status: TicketStatus; priority: TicketPriority; assignedTo: string | null }>

export function fetchAdminTickets(filters: TicketFilters, signal?: AbortSignal) {
  const query = new URLSearchParams({ page: String(filters.page), limit: '20' })
  for (const key of ['status', 'priority', 'assignedTo', 'q'] as const) if (filters[key]) query.set(key, filters[key])
  return getJson<Page<AdminTicket> & { counts: TicketCounts; firstResponseHours: number }>(`${adminBase}?${query}`, { ...withCookie, signal })
}
export const fetchAdminTicket = (id: string, signal?: AbortSignal) =>
  getJson<{ ticket: AdminTicket; messages: AdminTicketMessage[] }>(`${adminBase}/${encodeURIComponent(id)}`, { ...withCookie, signal })
export const updateAdminTicket = (id: string, changes: TicketChanges) => patchJson(`${adminBase}/${encodeURIComponent(id)}`, changes, withCookie)
export const replyAdminTicket = async (id: string, reply: { body: string; internal: boolean; status?: 'open' | 'pending' | 'resolved' }) =>
  (await postJson(`${adminBase}/${encodeURIComponent(id)}/messages`, reply, withCookie)) as { emailed: boolean }
export const fetchAssignees = async (signal?: AbortSignal) =>
  (await getJson<{ assignees: { id: string; name: string }[] }>(`${API_URL}/admin/support/assignees`, { ...withCookie, signal })).assignees
