/**
 * Decoración de temporada (funciones puras). Misma lista que el backend (`config/decor.ts`).
 * - off: nada · auto: la del calendario de Costa Rica · una festividad: fija, sin importar la fecha.
 */
export const SEASONS = ['patrias', 'navidad', 'anio_nuevo', 'san_valentin', 'dia_madre', 'halloween'] as const
export type Season = (typeof SEASONS)[number]
export const DECOR_MODES = ['off', 'auto', ...SEASONS] as const
export type DecorMode = (typeof DECOR_MODES)[number]

/** Fechas de cada festividad (mes 1-12, día), de inicio a fin, ambos incluidos. */
const CALENDAR: readonly { season: Season; from: [number, number]; to: [number, number] }[] = [
  // Del 1 de enero al 6: fin de las fiestas de fin de año.
  { season: 'anio_nuevo', from: [1, 1], to: [1, 6] },
  { season: 'san_valentin', from: [2, 7], to: [2, 14] },
  // Día de la Madre en Costa Rica: 15 de agosto.
  { season: 'dia_madre', from: [8, 8], to: [8, 15] },
  // Mes de la patria: desfiles, faroles y banderas hasta el 15 de septiembre.
  { season: 'patrias', from: [9, 1], to: [9, 15] },
  { season: 'halloween', from: [10, 24], to: [10, 31] },
  { season: 'navidad', from: [12, 1], to: [12, 26] },
  { season: 'anio_nuevo', from: [12, 27], to: [12, 31] },
]

const asNumber = (month: number, day: number) => month * 100 + day

/** La festividad del calendario para un día (en la hora de Costa Rica), o null si no hay ninguna. */
export function seasonFor(date: Date): Season | null {
  const [, month, day] = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Costa_Rica', year: 'numeric', month: 'numeric', day: 'numeric' })
    .formatToParts(date)
    .filter((p) => p.type !== 'literal')
    .map((p) => Number(p.value))
  const today = asNumber(month!, day!)
  return CALENDAR.find((c) => today >= asNumber(...c.from) && today <= asNumber(...c.to))?.season ?? null
}

/** Lo que se dibuja con un modo elegido: nada, la del calendario o la festividad fija. */
export function resolveDecor(mode: string | null | undefined, date = new Date()): Season | null {
  if (mode === 'auto') return seasonFor(date)
  return (SEASONS as readonly string[]).includes(mode ?? '') ? (mode as Season) : null
}

/** Valida un modo que llega de afuera (API o caché); lo desconocido cuenta como «sin decoración». */
export const toDecorMode = (value: unknown): DecorMode =>
  (DECOR_MODES as readonly unknown[]).includes(value) ? (value as DecorMode) : 'off'
