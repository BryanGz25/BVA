import { HttpError, postJson } from './httpClient'
import { API_URL } from './apiBase'

/** Estados de una solicitud en el CRM (los mismos del backend). */
export type RequestStatus = 'new' | 'in_progress' | 'won' | 'lost' | 'closed'

/** Un mensaje de la conversación: de la persona (client) o la respuesta de BVA (bva). */
export type TrackedMessage = { id: string | number; sender: 'client' | 'bva'; body: string; createdAt: string }

export type TrackedRequest = {
  code: string
  type: 'contact' | 'purchase'
  status: RequestStatus
  offering: 'white_page' | 'modular' | null
  /** Lo que la persona escribió al enviar la solicitud. */
  message: string | null
  messages: TrackedMessage[]
  createdAt: string
  updatedAt: string
}

/** Estado de navegación con el que /seguimiento llega con el código y el correo ya escritos. */
export type TrackingPrefill = { tracking: { code: string; email: string } }

const STATUSES: readonly RequestStatus[] = ['new', 'in_progress', 'won', 'lost', 'closed']

function isMessage(value: unknown): value is TrackedMessage {
  const v = value as Record<string, unknown> | null
  return !!v && (v.sender === 'client' || v.sender === 'bva') && typeof v.body === 'string' && typeof v.createdAt === 'string'
}

/** Valida la respuesta y completa lo que una API anterior no mandaba (mensaje y conversación). */
function asTracked(value: unknown): TrackedRequest | null {
  if (!value || typeof value !== 'object') return null
  const v = value as Record<string, unknown>
  if (typeof v.code !== 'string' || !STATUSES.includes(v.status as RequestStatus) || typeof v.createdAt !== 'string') return null
  return {
    ...(v as TrackedRequest),
    message: typeof v.message === 'string' ? v.message : null,
    messages: Array.isArray(v.messages) ? v.messages.filter(isMessage) : [],
  }
}

/**
 * Consulta el estado de una solicitud con su código y el correo con que se envió.
 * Devuelve null si no existe (o el correo no coincide); lanza error si falla la conexión.
 */
export async function trackRequest(code: string, email: string): Promise<TrackedRequest | null> {
  try {
    const reply = await postJson(`${API_URL}/requests/track`, { code: code.trim(), email: email.trim() })
    return asTracked(reply)
  } catch (error) {
    if (error instanceof HttpError && (error.status === 404 || error.status === 400)) return null
    throw error
  }
}

/** Motivo por el que no se pudo enviar un mensaje: cerrada (409), tope de mensajes (429) u otro. */
export type MessageFailure = 'closed' | 'limit' | 'error'

/**
 * La persona agrega un mensaje a su solicitud con el mismo código y correo del seguimiento.
 * Devuelve la solicitud actualizada (con la conversación) o el motivo del fallo.
 */
export async function sendTrackingMessage(code: string, email: string, body: string): Promise<TrackedRequest | MessageFailure> {
  try {
    const reply = await postJson(`${API_URL}/requests/track/messages`, { code: code.trim(), email: email.trim(), body: body.trim() })
    return asTracked(reply) ?? 'error'
  } catch (error) {
    if (error instanceof HttpError && error.status === 409) return 'closed'
    if (error instanceof HttpError && error.status === 429) return 'limit'
    return 'error'
  }
}
