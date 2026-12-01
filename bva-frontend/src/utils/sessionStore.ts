/**
 * Estado de la sesión en el cliente: una marca de «hay sesión» (para el encabezado) y la última
 * actividad compartida entre pestañas. Nunca guarda el token: la sesión real es la cookie HttpOnly.
 */
import { HttpError } from '../services/httpClient'
import { IDLE_POLICY, idlePhase } from './idleSession'

export const SESSION_KEY = 'bva:sesion'
export const ACTIVITY_KEY = 'bva:actividad'
/** La marca de sesión cambió en esta pestaña (en las otras avisa el evento `storage`). */
export const SESSION_CHANGE_EVENT = 'bva:sesion-cambio'
/** El servidor respondió 401 a mitad de la sesión. */
export const UNAUTHORIZED_EVENT = 'bva:sesion-no-autorizada'

export type SessionKind = 'admin' | 'panel'

const read = (key: string): string | null => {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

const write = (key: string, value: string | null) => {
  try {
    if (value === null) window.localStorage.removeItem(key)
    else window.localStorage.setItem(key, value)
  } catch {
    // Sin almacenamiento: cada pestaña lleva su propia cuenta.
  }
}

/** Última actividad registrada por cualquier pestaña (0 si no hay). */
export const readActivity = () => Number(read(ACTIVITY_KEY)) || 0

export const writeActivity = (time: number) => write(ACTIVITY_KEY, String(time))

export function markSession(kind: SessionKind, now = Date.now()) {
  write(SESSION_KEY, kind)
  writeActivity(now)
  window.dispatchEvent(new Event(SESSION_CHANGE_EVENT))
}

/** Borra la marca. Con `kind`, solo si es de ese tipo (un 401 del panel no cierra la de admin). */
export function clearSession(kind?: SessionKind) {
  if (kind && read(SESSION_KEY) !== kind) return
  write(SESSION_KEY, null)
  write(ACTIVITY_KEY, null)
  window.dispatchEvent(new Event(SESSION_CHANGE_EVENT))
}

/** Qué sesión parece abierta: la marca existe y no ha pasado el plazo de inactividad. */
export function readSession(now = Date.now()): SessionKind | null {
  const kind = read(SESSION_KEY)
  if (kind !== 'admin' && kind !== 'panel') return null
  return idlePhase(now, readActivity(), IDLE_POLICY).phase === 'expired' ? null : kind
}

/** El servidor dice que no hay sesión o no hay permiso (no es un fallo de red). */
export const isAuthError = (error: unknown) =>
  error instanceof HttpError && (error.status === 401 || error.status === 403)

/** Avisa a la sesión abierta que una petición recibió 401. Devuelve si lo era. */
export function reportUnauthorized(error: unknown): boolean {
  if (!(error instanceof HttpError) || error.status !== 401) return false
  window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
  return true
}
