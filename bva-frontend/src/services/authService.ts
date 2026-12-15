import { HttpError, getJson, postJson } from './httpClient'
import { API_URL } from './apiBase'

/**
 * `tenantSlug`: solo después de elegir negocio, cuando el correo tiene cuenta en varios.
 * null = eligió el equipo de BVA.
 */
export type LoginRequest = { email: string; password: string; tenantSlug?: string | null }
/** Negocio que se puede elegir (slug null = equipo de BVA). Solo llega tras validar la contraseña. */
export type LoginChoice = { slug: string | null; name: string }
export type LoginReply =
  | { kind: 'user' }
  | { kind: 'choose'; tenants: LoginChoice[] }
  /** Equipo de BVA: la contraseña no abre sesión. Falta el código de la app autenticadora… */
  | { kind: 'mfa' }
  /** …o configurarla por primera vez. */
  | { kind: 'mfa_setup' }
  /** Solo en la computadora de desarrollo (DEV_SKIP_ADMIN_MFA del backend): el equipo de BVA ya entró. */
  | { kind: 'admin' }

/**
 * Inicia sesión con el correo y la contraseña; el servidor decide si es un cliente o el equipo de BVA.
 * La sesión queda en una cookie HttpOnly que pone el servidor: aquí nunca se ve ni se guarda un token.
 */
export async function login({ email, password, tenantSlug }: LoginRequest): Promise<LoginReply> {
  const body = { email: email.trim(), password }
  if (tenantSlug === null) {
    const step = (await postJson(`${API_URL}/admin/auth/login`, body, { credentials: 'include' })) as { kind?: string } | null
    return step?.kind === 'admin' ? { kind: 'admin' } : step?.kind === 'mfa_setup' ? { kind: 'mfa_setup' } : { kind: 'mfa' }
  }
  const reply = (await postJson(`${API_URL}/auth/login`, tenantSlug ? { ...body, tenantSlug } : body, {
    credentials: 'include',
  })) as LoginReply | null
  return reply?.kind === 'choose' || reply?.kind === 'mfa' || reply?.kind === 'mfa_setup' || reply?.kind === 'admin' ? reply : { kind: 'user' }
}

/* ───────────── Segundo factor del equipo de BVA ───────────── */

const withCookie = { credentials: 'include' } as const

/** Código de la app autenticadora (6 dígitos) o de recuperación (XXXX-XXXX). Abre la sesión. */
export async function verifyAdminCode(code: string): Promise<void> {
  await postJson(`${API_URL}/admin/auth/mfa`, { code }, withCookie)
}

/** Primera vez: la clave para la app. Solo existe en esta respuesta; no se guarda en el navegador. */
export type AdminSetup = { secret: string; otpauthUrl: string }
export async function startAdminSetup(): Promise<AdminSetup> {
  return (await postJson(`${API_URL}/admin/auth/mfa/setup`, {}, withCookie)) as AdminSetup
}

/** Confirma la app con su primer código, abre la sesión y devuelve los códigos de recuperación (una sola vez). */
export async function confirmAdminSetup(code: string): Promise<string[]> {
  const reply = (await postJson(`${API_URL}/admin/auth/mfa/confirm`, { code }, withCookie)) as { recoveryCodes?: string[] } | null
  return reply?.recoveryCodes ?? []
}

/** Deja el segundo paso de cualquier ingreso (el servidor lo invalida y borra su cookie). */
export async function cancelLoginStep(): Promise<void> {
  await postJson(`${API_URL}/auth/challenge/cancel`, {}, withCookie)
}

/* ───────────── Inicio con Google + código por correo ───────────── */

/** Formas de ingreso disponibles. Si la consulta falla, Google queda oculto: la contraseña siempre sirve. */
export async function fetchAuthMethods(signal?: AbortSignal): Promise<{ google: boolean }> {
  try {
    const data = await getJson<{ google?: boolean }>(`${API_URL}/auth/methods`, { signal })
    return { google: data.google === true }
  } catch {
    return { google: false }
  }
}

/** Dirección a la que se navega (no se llama con fetch): la API redirige a Google. */
export const googleStartUrl = () => `${API_URL}/auth/google/start`

export type GooglePending =
  | { step: 'code'; email: string; resendInSeconds: number; resendsLeft: number }
  | { step: 'choose'; email: string; tenants: { slug: string; name: string }[] }

/** En qué paso va el ingreso con Google (lo sabe la cookie de un solo uso que puso la API). */
export function fetchGooglePending(signal?: AbortSignal): Promise<GooglePending> {
  return getJson<GooglePending>(`${API_URL}/auth/google/pending`, { ...withCookie, signal })
}

export async function chooseGoogleTenant(tenantSlug: string): Promise<void> {
  await postJson(`${API_URL}/auth/google/choose`, { tenantSlug }, withCookie)
}

/** El código que llegó al correo. Si es correcto, abre la sesión de la empresa. */
export async function verifyGoogleCode(code: string): Promise<void> {
  await postJson(`${API_URL}/auth/google/verify`, { code }, withCookie)
}

export async function resendGoogleCode(): Promise<void> {
  await postJson(`${API_URL}/auth/google/resend`, {}, withCookie)
}

/** Super administrador con sesión abierta (lo que devuelve /admin/auth/me). */
export type AdminRole = 'owner' | 'support' | 'finance' | 'readonly'
export type AdminProfile = { id: string; email: string; fullName: string; role: string; adminRole?: AdminRole; twoFactor?: boolean; mfaEnabled?: boolean }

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
