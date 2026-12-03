/** Textos legales versionados: publicar es del super administrador; leer la vigente es público. */
import { API_URL } from './apiBase'
import { HttpError, getJson, putJson } from './httpClient'

export const LEGAL_KEYS = ['terminos', 'privacidad', 'cookies'] as const
export type LegalKey = (typeof LEGAL_KEYS)[number]

export type LegalVersion = { document: LegalKey; version: string; title: string; publishedAt: string }
export type LegalCurrent = LegalVersion & { body: string }
export type LegalInput = { version: string; title: string; body: string }

const withCookie = { credentials: 'include' as const }

export const fetchLegalHistory = (signal?: AbortSignal) =>
  getJson<{ items: LegalVersion[] }>(`${API_URL}/admin/legal`, { ...withCookie, signal })

/** La versión vigente, o null si el documento nunca se publicó. El parámetro evita la caché: se acaba de publicar. */
export async function fetchCurrentLegal(key: LegalKey, signal?: AbortSignal): Promise<LegalCurrent | null> {
  try {
    return await getJson<LegalCurrent>(`${API_URL}/public/legal/${key}?t=${Date.now()}`, { signal })
  } catch (error) {
    if (error instanceof HttpError && error.status === 404) return null
    throw error
  }
}

export const publishLegal = (key: LegalKey, input: LegalInput) =>
  putJson(`${API_URL}/admin/legal/${key}`, input, withCookie)
