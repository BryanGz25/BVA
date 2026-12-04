import { deleteJson, getJson, patchJson, postJson } from './httpClient'
import { API_URL } from './apiBase'

export type InboxView = 'attend' | 'handled' | 'all'
export type BotStatus = 'pending' | 'processing' | 'sent' | 'review' | 'failed' | 'disabled' | 'uncertain'

/** Mensaje recibido por WhatsApp. `answered`: el bot lo respondió. */
export type InboxMessage = {
  id: string
  chatId: string
  text: string
  status: BotStatus
  answered: boolean
  handledAt: string | null
  handledBy: string | null
  receivedAt: string
}

/** Respuesta automática: si el mensaje contiene `contains`, el bot responde `reply` (sin IA). */
export type WhatsappRule = { id: string; contains: string; reply: string }

const options = { credentials: 'include' as const }
const messages = `${API_URL}/waha/messages`
const rules = `${API_URL}/waha/rules`
const one = (base: string, id: string) => `${base}/${encodeURIComponent(id)}`

export const fetchInbox = (view: InboxView, page: number, signal: AbortSignal) =>
  getJson<{ items: InboxMessage[]; pages: number; toAttend: number }>(`${messages}?view=${view}&page=${page}&limit=20`, { ...options, signal })

export const setHandled = (id: string, handled: boolean) => patchJson(one(messages, id), { handled }, options)

export const fetchRules = (signal: AbortSignal) =>
  getJson<{ items: WhatsappRule[] }>(`${rules}?limit=100`, { ...options, signal })

export const saveRule = (rule: { id?: string; contains: string; reply: string }) =>
  rule.id
    ? patchJson(one(rules, rule.id), { contains: rule.contains, reply: rule.reply }, options)
    : postJson(rules, { contains: rule.contains, reply: rule.reply }, options)

export const deleteRule = (id: string) => deleteJson(one(rules, id), options)
