import { HttpError, getJson, postJson } from './httpClient'
import { API_URL } from './apiBase'

/**
 * `tenantSlug`: solo después de elegir negocio, cuando el correo tiene cuenta en varios.
 * null = eligió el equipo de BVA.
 */
export type LoginRequest = { email: string; password: string; tenantSlug?: string | null; /** Código de la app de autenticación (equipo de BVA con segundo factor). */ code?: string }
/** Negocio que se puede elegir (slug null = equipo de BVA). Solo llega tras validar la contraseña. */
export type LoginChoice = { slug: string | null; name: string }
export type LoginReply = { kind: 'user' | 'super_admin' } | { kind: 'choose'; tenants: LoginChoice[] }

/**
 * Inicia sesión con el correo y la contraseña; el servidor decide si es un cliente o el equipo de BVA.
 * La sesión queda en una cookie HttpOnly que pone el servidor: aquí nunca se ve ni se guarda un token.
 */
export async function login({ email, password, tenantSlug, code }: LoginRequest): Promise<LoginReply> {
  const body = { email: email.trim(), password, ...(code?.trim() ? { code: code.trim() } : {}) }
  if (tenantSlug === null) {
    await postJson(`${API_URL}/admin/auth/login`, body, { credentials: 'include' })
    return { kind: 'super_admin' }
  }
  const reply = (await postJson(`${API_URL}/auth/login`, tenantSlug ? { ...body, tenantSlug } : body, {
    credentials: 'include',
  })) as LoginReply | null
  return reply?.kind === 'choose' || reply?.kind === 'super_admin' ? reply : { kind: 'user' }
}

/** Super administrador con sesión abierta (lo que devuelve /admin/auth/me). */
export type AdminRole = 'owner' | 'support' | 'finance' | 'readonly'
export type AdminProfile = { id: string; email: string; fullName: string; role: string; adminRole?: AdminRole; twoFactor?: boolean }

/** Pide la sesión del super administrador. Lanza HttpError 401 si no hay sesión válida. */
export async function fetchAdminSession(signal?: AbortSignal): Promise<AdminProfile> {
  const data = await getJson<{ admin: AdminProfile }>(`${API_URL}/admin/auth/me`, {
    credentials: 'include',
    signal,
  })
  return data.admin
}

/** Cierra la sesión del super administrador (el servidor borra la cookie). */
export async function logoutAdmin(): Promise<void> {
  await postJson(`${API_URL}/admin/auth/logout`, {}, { credentials: 'include' })
}

export { HttpError }
