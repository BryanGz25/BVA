import { ENV } from '../config/env'
import { getJson } from './httpClient'
import { MOCK_TENANTS, type TenantTheme } from '../config/tenants'

const API_URL = (ENV.vars['VITE_TENANT_API_URL'] ?? '').replace(
  /\/+$/,
  '',
)
const MOCK_DELAY_MS = 150

/**
 * Configuración visual del cliente (tenant): { slug, name, primaryColor, logoUrl }.
 * Con VITE_TENANT_API_URL la pide al backend; sin ella, simula la respuesta.
 * Es información pública de marca: no lleva tokens ni datos privados.
 */
export async function fetchTenantTheme(
  slug: string,
  { signal }: { signal?: AbortSignal } = {},
): Promise<TenantTheme> {
  if (API_URL) {
    return getJson<TenantTheme>(`${API_URL}/tenants/${encodeURIComponent(slug)}/theme`, { signal })
  }
  await new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS))
  return MOCK_TENANTS[slug] ?? MOCK_TENANTS.bva
}
