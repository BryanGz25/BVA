import { getJson, postJson } from './httpClient'
import { API_URL } from './apiBase'
import { currentLegalVersions, forgetLegalVersions } from './legalService'
import type { SiteLeadValues } from '../hooks/useSiteLead'

/** Lo que la API publica de una empresa para dibujar su página (GET /api/tenants/:slug/site). */
export type PublicSite = {
  slug: string
  name: string
  industry: 'services' | 'health' | 'tourism' | 'ecommerce' | 'other'
  primaryColor: string
  logoUrl: string | null
  modules: string[]
  promotions: { id: string | number; title: string; description: string | null }[]
  /** Decoración de temporada que eligió la empresa (off, auto o una festividad). */
  decor?: string
}

export const fetchPublicSite = (slug: string, signal?: AbortSignal) =>
  getJson<PublicSite>(`${API_URL}/tenants/${encodeURIComponent(slug)}/site`, { signal })

/**
 * Solicitud de un cliente final a una empresa desde su página. Llega al panel de esa empresa
 * (y al CRM de BVA) con consentimiento expreso y la versión de la política aceptada.
 */
export async function sendSiteLead(
  slug: string,
  values: SiteLeadValues,
): Promise<{ trackingCode: string | null }> {
  const { privacyVersion } = await currentLegalVersions()
  const reply = (await postJson(`${API_URL}/requests`, {
    tenantSlug: slug,
    name: values.name.trim(),
    email: values.email.trim(),
    phone: values.phone.trim() || null,
    message: values.message.trim(),
    consent: values.consent,
    privacyVersion,
  }).catch((error: unknown) => {
    forgetLegalVersions(error)
    throw error
  })) as { trackingCode?: unknown } | null
  return { trackingCode: typeof reply?.trackingCode === 'string' ? reply.trackingCode : null }
}
