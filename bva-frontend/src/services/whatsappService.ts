import { deleteJson, getJson, patchJson, postJson } from './httpClient'
import { API_URL } from './apiBase'

export type BotStatus = 'pending' | 'processing' | 'sent' | 'review' | 'failed' | 'disabled' | 'uncertain'
export type ChatSender = 'customer' | 'bot' | 'person' | 'phone'

/** Una conversación en la lista: último mensaje y cuántos esperan a una persona. */
export type ChatSummary = {
  chatId: string
  name: string | null
  last: { text: string; direction: 'in' | 'out'; sender: ChatSender; at: string }
  toAttend: number
  botPaused: boolean
  /** Lo último que entendió la IA que quiere el cliente (compra, cita, queja…). */
  intent?: string | null
}

/** Mensaje de un chat. `status` es lo que hizo el bot con un mensaje del cliente. */
export type ChatMessage = {
  id: string
  direction: 'in' | 'out'
  sender: ChatSender
  text: string
  status: BotStatus
  handled: boolean
  at: string
  /** Solo en mensajes del cliente: qué entendió la IA, por qué lo dejó para una persona y su borrador. */
  intent?: string | null
  note?: string | null
  suggestion?: string | null
}

export type ChatPage = { botPaused: boolean; messages: ChatMessage[]; more: boolean }

/** Respuesta automática: si el mensaje contiene `contains`, el bot responde `reply` (sin IA). */
export type WhatsappRule = { id: string; contains: string; reply: string }

const options = { credentials: 'include' as const }
const chats = `${API_URL}/waha/chats`
const rules = `${API_URL}/waha/rules`
const one = (base: string, id: string) => `${base}/${encodeURIComponent(id)}`

const chatUrl = (chatId: string) => `${chats}/${encodeURIComponent(chatId)}`

export const fetchChats = (signal: AbortSignal) => getJson<{ chats: ChatSummary[] }>(chats, { ...options, signal })

export const fetchChat = (chatId: string, signal: AbortSignal, before?: string) =>
  getJson<ChatPage>(`${chatUrl(chatId)}/messages${before ? `?before=${encodeURIComponent(before)}` : ''}`, { ...options, signal })

/** Enviar pasa por WhatsApp: puede tardar más que una petición normal. */
export const sendChatMessage = (chatId: string, text: string) =>
  postJson(`${chatUrl(chatId)}/messages`, { text }, { ...options, timeoutMs: 25_000 }) as Promise<ChatPage>

export const updateChat = (chatId: string, changes: { botPaused?: boolean; handled?: true }) =>
  patchJson(chatUrl(chatId), changes, options) as Promise<ChatPage>

export const fetchRules = (signal: AbortSignal) =>
  getJson<{ items: WhatsappRule[] }>(`${rules}?limit=100`, { ...options, signal })

export const saveRule = (rule: { id?: string; contains: string; reply: string }) =>
  rule.id
    ? patchJson(one(rules, rule.id), { contains: rule.contains, reply: rule.reply }, options)
    : postJson(rules, { contains: rule.contains, reply: rule.reply }, options)

export const deleteRule = (id: string) => deleteJson(one(rules, id), options)
