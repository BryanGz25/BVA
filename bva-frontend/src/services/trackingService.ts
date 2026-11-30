import { HttpError, postJson } from './httpClient'
import { API_URL } from './apiBase'

/** Estados de una solicitud en el CRM (los mismos del backend). */
export type RequestStatus = 'new' | 'in_progress' | 'won' | 'lost' | 'closed'

export type TrackedRequest = {
  code: string
  type: 'contact' | 'purchase'
  status: RequestStatus
  offering: 'white_page' | 'modular' | null
  createdAt: string
  updatedAt: string
}

/** Estado de navegación con el que /seguimiento llega con el código y el correo ya escritos. */
export type TrackingPrefill = { tracking: { code: string; email: string } }

const STATUSES: readonly RequestStatus[] = ['new', 'in_progress', 'won', 'lost', 'closed']

function isTracked(value: unknown): value is TrackedRequest {
  if (!value || typeof value !== 'object') return false
  const v = value as Record<string, unknown>
  return typeof v.code === 'string' && STATUSES.includes(v.status as RequestStatus) && typeof v.createdAt === 'string'
}

/**
 * Consulta el estado de una solicitud con su código y el correo con que se envió.
 * Devuelve null si no existe (o el correo no coincide); lanza error si falla la conexión.
 */
export async function trackRequest(code: string, email: string): Promise<TrackedRequest | null> {
  try {
    const reply = await postJson(`${API_URL}/requests/track`, { code: code.trim(), email: email.trim() })
    return isTracked(reply) ? reply : null
  } catch (error) {
    if (error instanceof HttpError && (error.status === 404 || error.status === 400)) return null
    throw error
  }
}
