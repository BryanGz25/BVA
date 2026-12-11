/**
 * Decoración de temporada de las páginas públicas (la de BVA y la de cada empresa).
 * - off: sin decoración.
 * - auto: la del calendario de Costa Rica (15 de septiembre, Navidad, etc.); fuera de fecha, nada.
 * - el resto: una festividad fija, sin importar la fecha.
 * El frontend tiene la misma lista en `utils/seasons.ts`.
 */
export const DECOR_SEASONS = ['patrias', 'navidad', 'anio_nuevo', 'san_valentin', 'dia_padre', 'guanacaste', 'dia_madre', 'halloween', 'black_friday'] as const
export const DECOR_MODES = ['off', 'auto', ...DECOR_SEASONS] as const
export type DecorMode = (typeof DECOR_MODES)[number]
