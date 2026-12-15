import type { CatalogItem } from './types.js'

/**
 * Búsqueda en el catálogo por palabras: «limpieza dental precio» busca «limpieza» y «dental» por
 * separado (no la frase completa) y ordena por cuántas coinciden en nombre y descripción. La usan
 * el backend (consulta) y la herramienta `buscar_catalogo` (saber si hubo coincidencias).
 */

/** Palabras que no ayudan a encontrar un producto o servicio. */
const STOPWORDS = new Set([
  'a', 'al', 'algo', 'algun', 'alguna', 'cual', 'cuales', 'cuanto', 'cuanta', 'cuantos', 'cuantas', 'cuesta', 'cuestan', 'con', 'de', 'del',
  'el', 'ella', 'en', 'es', 'esta', 'este', 'hay', 'la', 'las', 'le', 'lo', 'los', 'me', 'mi', 'mis', 'para', 'por', 'precio', 'precios',
  'que', 'quiero', 'se', 'sin', 'son', 'su', 'sus', 'tiene', 'tienen', 'tienes', 'un', 'una', 'unas', 'unos', 'usted', 'valor', 'vale', 'y', 'o',
])
const MAX_TERMS = 6

/** Minúsculas y sin tildes, para comparar «Limpieza» con «limpiéza». */
export const fold = (text: string) => text.normalize('NFD').replace(/\p{M}+/gu, '').toLowerCase()

/** Palabras útiles de la consulta: sin signos, sin palabras vacías, sin repetir y máximo 6. */
export function catalogTerms(query: string | null | undefined): string[] {
  if (!query) return []
  const words = query.split(/[^\p{L}\p{N}]+/u).filter(Boolean)
  const terms: string[] = []
  for (const word of words) {
    const key = fold(word)
    if ((key.length < 3 && !/^\d+$/.test(key)) || STOPWORDS.has(key) || terms.some((t) => fold(t) === key)) continue
    terms.push(word)
    if (terms.length === MAX_TERMS) break
  }
  return terms
}

/** Cuántas palabras aparecen en el nombre más cuántas en la descripción. */
export function catalogScore(item: Pick<CatalogItem, 'name' | 'description'>, terms: readonly string[]): number {
  const name = fold(item.name)
  const description = fold(item.description ?? '')
  return terms.reduce((score, term) => {
    const key = fold(term)
    return score + (name.includes(key) ? 1 : 0) + (description.includes(key) ? 1 : 0)
  }, 0)
}

/** Las coincidencias, de más a menos palabras encontradas (empate: por nombre). */
export function rankCatalog<T extends Pick<CatalogItem, 'name' | 'description'>>(items: readonly T[], terms: readonly string[]): T[] {
  return items
    .map((item) => ({ item, score: catalogScore(item, terms) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name, 'es'))
    .map((x) => x.item)
}

/** Aviso a la IA cuando la empresa no tiene ningún producto ni servicio activo. */
export const CATALOG_EMPTY_NOTICE =
  'La empresa no tiene productos ni servicios cargados. No inventes precios, servicios ni disponibilidad: di que una persona de la empresa le confirma.'

/** Aviso cuando ningún producto coincide con la búsqueda y se muestran los primeros del catálogo. */
export const CATALOG_NO_MATCH_NOTICE =
  'Ningún producto o servicio coincide con la búsqueda. Estos son los primeros del catálogo: no digas que la empresa ofrece algo que no aparece aquí.'
