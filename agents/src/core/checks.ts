import type { RunMemory } from './types.js'

/**
 * Ayudas para que cada agente revise en código lo que entregó la IA contra lo que realmente
 * devolvieron las herramientas. Así un id inventado o una suma mal hecha nunca llega al cliente.
 */

/** Todos los elementos devueltos por una herramienta (aplana listas de varias llamadas). */
export function rows<T>(memory: RunMemory, tool: string): T[] {
  return memory.results<unknown>(tool).flatMap((result) => (Array.isArray(result) ? (result as T[]) : []))
}

/** Resultado de la llamada cuya entrada cumple la condición (la última, si hubo varias). */
export function callWith<T>(memory: RunMemory, tool: string, match: (args: Record<string, unknown>) => boolean): T | undefined {
  const found = memory.calls.filter((c) => c.tool === tool && match(c.args)).at(-1)
  return found?.result as T | undefined
}

/** Ids entregados que no existen en los datos. */
export function unknownIds(given: Iterable<string>, known: Iterable<string>): string[] {
  const valid = new Set([...known].map(String))
  return [...new Set([...given].map(String))].filter((id) => !valid.has(id))
}

/** Valores repetidos en una lista. */
export function duplicates(values: Iterable<string>): string[] {
  const seen = new Set<string>()
  const repeated = new Set<string>()
  for (const value of values) (seen.has(value) ? repeated : seen).add(value)
  return [...repeated]
}

export const listOf = (ids: string[], max = 5) => (ids.length > max ? `${ids.slice(0, max).join(', ')} y ${ids.length - max} más` : ids.join(', '))

/** Hashtags limpios: con #, sin espacios ni repetidos, máximo `max`. */
export function cleanHashtags(tags: unknown, max = 10): string[] {
  if (!Array.isArray(tags)) return []
  const clean = tags
    .map((tag) => String(tag).trim().replace(/\s+/g, ''))
    .filter(Boolean)
    .map((tag) => (tag.startsWith('#') ? tag : `#${tag}`))
  return [...new Set(clean)].slice(0, max)
}

/**
 * ¿El texto menciona la hora `HH:mm` (24 horas)? Acepta 15:00, 3:00 p. m., 3:00 pm y 09:00 / 9:00 a. m.
 * Un "3:00" sin a. m. o p. m. solo vale para las horas de la mañana (no se confunde con las 15:00).
 */
export function mentionsTime(text: string, hhmm: string): boolean {
  const [hours, minutes] = hhmm.split(':').map(Number)
  const mm = String(minutes).padStart(2, '0')
  const clean = text.toLowerCase().replace(/\./g, '').replace(/\s+/g, ' ')
  const at = (h: string) => new RegExp(`(^|[^\\d])${h}:${mm}(?!\\d)`)
  // 24 horas con dos dígitos: 15:00, 09:00.
  if (at(String(hours).padStart(2, '0')).test(clean)) return true
  const h12 = hours % 12 === 0 ? 12 : hours % 12
  const suffix = hours < 12 ? 'a ?m' : 'p ?m'
  if (new RegExp(`(^|[^\\d])0?${h12}:${mm} ?${suffix}`).test(clean)) return true
  // 24 horas sin cero (9:00) solo para la mañana, que no se confunde con la tarde.
  return hours < 12 && at(String(hours)).test(clean) && !new RegExp(`(^|[^\\d])${hours}:${mm} ?p ?m`).test(clean)
}

export const cents = (value: unknown) => Math.round(Number(value ?? 0) * 100)
export const round2 = (value: number) => Math.round(value * 100) / 100
