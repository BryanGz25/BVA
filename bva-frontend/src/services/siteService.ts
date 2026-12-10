import { getJson, postJson } from './httpClient'
import { API_URL } from './apiBase'
import { LEGAL } from '../config/legal'
import type { SiteLeadValues } from '../hooks/useSiteLead'

/** Lo que la API publica de una empresa para dibujar su página (GET /api/tenants/:slug/site). */
export type PublicSite = {
  slug: string
  name: string
  industry: 'services' | 'health' | 'tourism' | 'ecommerce' | 'other'
  primaryColor: string
  logoUrl: string | null
  /** Decoración de temporada que la empresa eligió en su panel (off, auto o una festividad). */
  decor?: string
  modules: string[]
  promotions: { id: string | number; title: string; description: string | null }[]
}

export const fetchPublicSite = (slug: string, signal?: AbortSignal) =>
  getJson<PublicSite>(`${API_URL}/tenants/${encodeURIComponent(slug)}/site`, { signal })

/**
 * Solicitud de un cliente final a una empresa desde su página. Llega al panel de esa empresa
 * (y al CRM de BVA) con consentimiento expreso y la versión de la política aceptada.
 */
export async function sendSiteLead(slug: string, values: SiteLeadValues): Promise<{ trackingCode: string | null }> {
  const reply = (await postJson(`${API_URL}/requests`, {
    tenantSlug: slug,
    name: values.name.trim(),
    email: values.email.trim(),
    phone: values.phone.trim() || null,
    message: values.message.trim(),
    consent: values.consent,
    privacyVersion: LEGAL.privacyVersion,
  })) as { trackingCode?: unknown } | null
  return { trackingCode: typeof reply?.trackingCode === 'string' ? reply.trackingCode : null }
}
