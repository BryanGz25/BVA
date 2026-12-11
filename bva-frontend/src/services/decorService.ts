import { getJson, putJson } from './httpClient'
import { API_URL } from './apiBase'
import { readStorage, writeStorage } from '../utils/storage'
import { toDecorMode, type DecorMode } from '../utils/seasons'

/** Decoración de temporada que BVA eligió para su sitio (GET /api/public/decor). */
export async function fetchSiteDecor(signal?: AbortSignal): Promise<DecorMode> {
  const reply = await getJson<{ decor: { mode: string } }>(`${API_URL}/public/decor`, { signal })
  return toDecorMode(reply.decor?.mode)
}

/** La que eligió el equipo de BVA, para el panel (GET /api/admin/settings). */
export async function fetchAdminDecor(signal?: AbortSignal): Promise<DecorMode> {
  const reply = await getJson<{ settings: { decor?: { value: { mode: string } } } }>(`${API_URL}/admin/settings`, { signal })
  return toDecorMode(reply.settings.decor?.value.mode ?? 'auto')
}

/** Guarda la decoración del sitio de BVA (PUT /api/admin/settings/decor; solo un dueño). */
export const saveAdminDecor = (mode: DecorMode) => putJson(`${API_URL}/admin/settings/decor`, { mode })

const CACHE_KEY = 'bva:decoracion'

/** Lo último que se supo, para no esperar a la API al abrir el sitio (sin dato: según el calendario). */
export const cachedSiteDecor = (): DecorMode => toDecorMode(readStorage(CACHE_KEY) ?? 'auto')

export const rememberSiteDecor = (mode: DecorMode): void => void writeStorage(CACHE_KEY, mode)
