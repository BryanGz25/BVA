/**
 * Decoración de temporada (funciones puras). Misma lista que el backend (`config/decor.ts`).
 * - off: nada · auto: la del calendario de Costa Rica · una festividad: fija, sin importar la fecha.
 */
export const SEASONS = [
  'patrias',
  'navidad',
  'anio_nuevo',
  'san_valentin',
  'dia_padre',
  'guanacaste',
  'dia_madre',
  'halloween',
  'black_friday',
] as const
export type Season = (typeof SEASONS)[number]
export const DECOR_MODES = ['off', 'auto', ...SEASONS] as const
export type DecorMode = (typeof DECOR_MODES)[number]

type Range = { season: Season; from: number; to: number }

/** Día del año como número comparable: 15 de septiembre -> 915. */
const asNumber = (month: number, day: number) => month * 100 + day

/** Día del mes del n-ésimo día de la semana (0 domingo … 6 sábado): tercer domingo de junio, etc. */
export function nthWeekday(year: number, month: number, weekday: number, n: number): number {
  const first = new Date(Date.UTC(year, month - 1, 1)).getUTCDay()
  return 1 + ((weekday - first + 7) % 7) + (n - 1) * 7
}

/** Corre una fecha (mes, día) unos días, cruzando de mes si hace falta. */
function shift(year: number, month: number, day: number, days: number): number {
  const d = new Date(Date.UTC(year, month - 1, day + days))
  return asNumber(d.getUTCMonth() + 1, d.getUTCDate())
}

/**
 * Fechas de cada festividad en un año, de inicio a fin, ambos incluidos. Gana la primera que
 * coincida: por eso Navidad va antes que Black Friday (el Cyber Monday puede caer el 1 o 2 de diciembre).
 */
function calendar(year: number): Range[] {
  // Día del Padre en Costa Rica: tercer domingo de junio. Se ve la semana que termina ese domingo.
  const father = nthWeekday(year, 6, 0, 3)
  // Black Friday: el viernes después del cuarto jueves de noviembre; del lunes de esa semana al Cyber Monday.
  const thanksgiving = nthWeekday(year, 11, 4, 4)
  return [
    // Del 1 de enero al 6: fin de las fiestas de fin de año.
    { season: 'anio_nuevo', from: asNumber(1, 1), to: asNumber(1, 6) },
    { season: 'san_valentin', from: asNumber(2, 7), to: asNumber(2, 14) },
    { season: 'dia_padre', from: shift(year, 6, father, -6), to: asNumber(6, father) },
    // Anexión del Partido de Nicoya: 25 de julio.
    { season: 'guanacaste', from: asNumber(7, 18), to: asNumber(7, 25) },
    // Día de la Madre en Costa Rica: 15 de agosto.
    { season: 'dia_madre', from: asNumber(8, 8), to: asNumber(8, 15) },
    // Mes de la patria: desfiles, faroles y banderas hasta el 15 de septiembre.
    { season: 'patrias', from: asNumber(9, 1), to: asNumber(9, 15) },
    { season: 'halloween', from: asNumber(10, 24), to: asNumber(10, 31) },
    { season: 'navidad', from: asNumber(12, 1), to: asNumber(12, 26) },
    { season: 'black_friday', from: shift(year, 11, thanksgiving, -3), to: shift(year, 11, thanksgiving, 4) },
    { season: 'anio_nuevo', from: asNumber(12, 27), to: asNumber(12, 31) },
  ]
}

/** La festividad del calendario para un día (en la hora de Costa Rica), o null si no hay ninguna. */
export function seasonFor(date: Date): Season | null {
  const [year, month, day] = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Costa_Rica', year: 'numeric', month: 'numeric', day: 'numeric' })
    .formatToParts(date)
    .filter((p) => p.type !== 'literal')
    .map((p) => Number(p.value))
  const today = asNumber(month!, day!)
  return calendar(year!).find((c) => today >= c.from && today <= c.to)?.season ?? null
}

/** Lo que se dibuja con un modo elegido: nada, la del calendario o la festividad fija. */
export function resolveDecor(mode: string | null | undefined, date = new Date()): Season | null {
  if (mode === 'auto') return seasonFor(date)
  return (SEASONS as readonly string[]).includes(mode ?? '') ? (mode as Season) : null
}

/** Valida un modo que llega de afuera (API o caché); lo desconocido cuenta como «sin decoración». */
export const toDecorMode = (value: unknown): DecorMode =>
  (DECOR_MODES as readonly unknown[]).includes(value) ? (value as DecorMode) : 'off'
