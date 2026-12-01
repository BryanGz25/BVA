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

export const cents = (value: unknown) => Math.round(Number(value ?? 0) * 100)
export const round2 = (value: number) => Math.round(value * 100) / 100
