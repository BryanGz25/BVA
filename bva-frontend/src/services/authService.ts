import { HttpError, postJson } from './httpClient'

/** Base de la API de BVA. En desarrollo apunta al backend local. */
const API_URL = (
  (import.meta.env.VITE_API_URL as string | undefined) ?? (import.meta.env.DEV ? 'http://localhost:4000/api' : '/api')
).replace(/\/+$/, '')

export type LoginRequest = { tenant: string; email: string; password: string }

/**
 * Inicia sesión. Sin negocio entra como administrador de BVA; con negocio, como usuario de ese cliente.
 * La sesión queda en una cookie HttpOnly que pone el servidor: aquí nunca se ve ni se guarda un token.
 */
export async function login({ tenant, email, password }: LoginRequest): Promise<void> {
  const slug = tenant.trim().toLowerCase()
  const body = slug
    ? { tenantSlug: slug, email: email.trim(), password }
    : { email: email.trim(), password }
  await postJson(`${API_URL}${slug ? '/auth/login' : '/admin/auth/login'}`, body, { credentials: 'include' })
}

export { HttpError }
