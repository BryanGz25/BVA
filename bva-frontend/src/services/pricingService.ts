import { getJson } from './httpClient'
import { API_URL } from './apiBase'
import { applyPricing, type NetPricing } from '../config/pricing'

/** Precios vigentes (sin IVA) que BVA configuró en su panel. */
export const fetchPublicPricing = (signal?: AbortSignal) => getJson<{ pricing: NetPricing }>(`${API_URL}/public/pricing`, { signal })

const CACHE_KEY = 'bva:precios'

const isTable = (value: unknown): value is Record<string, number> =>
  Boolean(value) && typeof value === 'object' && Object.values(value as object).every((n) => Number.isInteger(n) && n > 0)

/** Lo que llegue (del servidor o guardado en el navegador) solo se usa si tiene la forma esperada. */
function asPricing(value: unknown): NetPricing | null {
  const p = value as Partial<NetPricing> | null
  if (!p || !isTable(p.blankPlans) || !isTable(p.modules) || !Number.isInteger(p.modularBase) || !Number.isInteger(p.monthlyCap)) return null
  return p as NetPricing
}

function readCache(): NetPricing | null {
  try {
    return asPricing(JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null'))
  } catch {
    return null
  }
}

/**
 * Al arrancar: usa al instante los últimos precios conocidos y luego pide los vigentes. Si
 * cambiaron, las páginas se vuelven a dibujar. Si la API falla, se quedan los del sitio.
 */
export async function loadLivePricing(): Promise<void> {
  const cached = readCache()
  if (cached) applyPricing(cached)
  try {
    const fresh = asPricing((await fetchPublicPricing()).pricing)
    if (!fresh) return
    applyPricing(fresh)
    localStorage.setItem(CACHE_KEY, JSON.stringify(fresh))
  } catch {
    // Sin conexión con la API: se muestran los precios conocidos.
  }
}
