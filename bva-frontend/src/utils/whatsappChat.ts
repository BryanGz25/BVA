import type { BotStatus, ChatMessage, ChatSummary } from '../services/whatsappService'

/** «50688887777@c.us» → «+50688887777». Un identificador privado (@lid) no muestra número. */
export function phoneOfChat(chatId: string): string | null {
  const digits = /^(\d{6,15})@c\.us$/.exec(chatId)?.[1]
  return digits ? `+${digits}` : null
}

/** Cómo se llama el chat: el nombre de WhatsApp, si no el número, si no un texto genérico. */
export const chatLabel = (chat: { chatId: string; name: string | null }, unknown: string) =>
  chat.name ?? phoneOfChat(chat.chatId) ?? unknown

/** Hora si es de hoy; si no, día y mes (hora de Costa Rica). */
export function chatTime(iso: string, now = new Date()): string {
  const at = new Date(iso)
  const zone = { timeZone: 'America/Costa_Rica' } as const
  const day = (d: Date) => d.toLocaleDateString('es-CR', zone)
  return day(at) === day(now)
    ? at.toLocaleTimeString('es-CR', { ...zone, hour: '2-digit', minute: '2-digit' })
    : at.toLocaleDateString('es-CR', { ...zone, day: '2-digit', month: '2-digit' })
}

/** Une lo ya cargado con una página nueva: sin repetir y en orden de llegada (el id crece). */
export function mergeMessages(current: readonly ChatMessage[], incoming: readonly ChatMessage[]): ChatMessage[] {
  const byId = new Map(current.map((m) => [m.id, m]))
  for (const m of incoming) byId.set(m.id, m)
  return [...byId.values()].sort((a, b) => Number(a.id) - Number(b.id))
}

const UNANSWERED: readonly BotStatus[] = ['pending', 'review', 'failed', 'disabled', 'uncertain']

/** Mensaje del cliente que el bot no respondió y nadie atendió. */
export const waitsForPerson = (m: ChatMessage) => m.direction === 'in' && !m.handled && UNANSWERED.includes(m.status)

/** Filtros de la lista: todos, los que esperan a una persona y los que respondió la IA. */
export const CHAT_FILTERS = ['all', 'person', 'ai'] as const
export type ChatFilter = (typeof CHAT_FILTERS)[number]

const matches: Record<ChatFilter, (chat: ChatSummary) => boolean> = {
  all: () => true,
  person: (chat) => chat.toAttend > 0,
  ai: (chat) => chat.toAttend === 0 && chat.last.sender === 'bot',
}

/** Chats que muestra el filtro, en el mismo orden (el más reciente arriba). */
export const filterChats = (chats: readonly ChatSummary[], filter: ChatFilter): ChatSummary[] => chats.filter(matches[filter])

/** Cuántos chats hay en cada filtro, para mostrarlo en las pastillas. */
export const chatFilterCounts = (chats: readonly ChatSummary[]): Record<ChatFilter, number> => ({
  all: chats.length,
  person: chats.filter(matches.person).length,
  ai: chats.filter(matches.ai).length,
})
