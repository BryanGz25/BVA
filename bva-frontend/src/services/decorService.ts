import { getJson } from './httpClient'
import { API_URL } from './apiBase'
import { toDecorMode, type DecorMode } from '../utils/seasons'

/** Decoración de temporada que BVA eligió para su sitio (GET /api/public/decor). */
export async function fetchSiteDecor(signal?: AbortSignal): Promise<DecorMode> {
  const reply = await getJson<{ decor: { mode: string } }>(`${API_URL}/public/decor`, { signal })
  return toDecorMode(reply.decor?.mode)
}

const CACHE_KEY = 'bva:decoracion'

/** Lo último que se supo, para no esperar a la API al abrir el sitio (sin dato: según el calendario). */
export function cachedSiteDecor(): DecorMode {
  try {
    return toDecorMode(localStorage.getItem(CACHE_KEY) ?? 'auto')
  } catch {
    return 'auto'
  }
}

export function rememberSiteDecor(mode: DecorMode): void {
  try {
    localStorage.setItem(CACHE_KEY, mode)
  } catch {
    // Sin almacenamiento (modo privado): se pide otra vez en la próxima visita.
  }
}
