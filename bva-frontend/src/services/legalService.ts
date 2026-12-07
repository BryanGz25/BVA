/**
 * Textos legales vigentes (públicos). Si BVA publicó una versión desde /admin, rige esa; si no,
 * rige el texto fijo del sitio (`config/legal.ts`). Las constancias de consentimiento guardan la
 * versión que rige, y la API la comprueba (409 `legal_outdated` si cambió con la página abierta).
 */
import { API_URL } from './apiBase'
import { getJson, HttpError } from './httpClient'
import { LEGAL } from '../config/legal'

export type LegalKey = 'terminos' | 'privacidad' | 'cookies'
export type PublishedLegal = {
  document: LegalKey
  version: string
  title: string
  body: string
  publishedAt: string
}

/** La versión publicada, o null si nunca se publicó o la API no responde (rige el texto fijo). */
export async function fetchPublishedLegal(
  key: LegalKey,
  signal?: AbortSignal,
): Promise<PublishedLegal | null> {
  try {
    return await getJson<PublishedLegal>(`${API_URL}/public/legal/${key}`, {
      signal,
      timeoutMs: 5000,
    })
  } catch (error) {
    if (signal?.aborted) throw error
    // 404 = no publicado; cualquier otro fallo = sin API (p. ej. el sitio estático): rige el texto fijo.
    return null
  }
}

export type LegalVersions = { termsVersion: string; privacyVersion: string }

let versions: Promise<LegalVersions> | null = null

/** Versiones vigentes de términos y privacidad, una sola consulta por visita. */
export function currentLegalVersions(): Promise<LegalVersions> {
  versions ??= Promise.all([
    fetchPublishedLegal('terminos'),
    fetchPublishedLegal('privacidad'),
  ]).then(([terms, privacy]) => ({
    termsVersion: terms?.version ?? LEGAL.termsVersion,
    privacyVersion: privacy?.version ?? LEGAL.privacyVersion,
  }))
  return versions
}

/** Si la API dice que los textos cambiaron, la próxima consulta vuelve a preguntar. */
export function forgetLegalVersions(error: unknown): void {
  if (error instanceof HttpError && error.code === 'legal_outdated') versions = null
}
