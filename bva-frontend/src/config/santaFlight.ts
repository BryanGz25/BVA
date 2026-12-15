/**
 * Navidad: Santa pasa en su trineo cada cierto tiempo y deja caer regalos. Todo es CSS (sin JS ni
 * temporizadores): el trineo y los regalos usan ciclos de la misma duración, y cada regalo arranca
 * con el retraso justo para caer cuando el trineo pasa por su columna.
 *
 * Si se cambia CYCLE o FLIGHT, hay que ajustar los porcentajes de `santa-fly` y `gift-drop` en styles.css
 * (el cruce ocupa FLIGHT / CYCLE = 30 % del ciclo).
 */
export const SANTA = {
  /** Cada cuántos segundos vuelve a pasar. */
  CYCLE: 45,
  /** Cuánto tarda en cruzar la pantalla: despacio, para que se alcance a leer el letrero. */
  FLIGHT: 13.5,
  /** Primera pasada: unos segundos después de abrir la página, no de golpe. */
  START: 4,
} as const

export type Gift = { left: number; box: string; ribbon: string; size: number; delay: number; mobile: boolean }

/**
 * Segundo en que el trineo (su saco) pasa sobre una columna `left` (% del ancho). El trineo entra
 * desde fuera de la pantalla: con los ocho renos mide cerca del 28 % del ancho (380 px en 1366 px)
 * y el saco va en el primer 18 %, así que la cuenta empieza a −23 %. Sale del todo cuando también pasa
 * el letrero de la cola (80 % del trineo, ~22 % de la pantalla): recorre 128 + 22 = 150 % del ancho.
 */
export const ENTRY = 23
export const SPAN = 150
export const passTime = (left: number) => SANTA.START + (SANTA.FLIGHT * (left + ENTRY)) / SPAN

const GIFTS: readonly Omit<Gift, 'delay'>[] = [
  { left: 10, box: '#D7262E', ribbon: '#F6C445', size: 28, mobile: true },
  { left: 24, box: '#1F8A4C', ribbon: '#F4F4F5', size: 24, mobile: false },
  { left: 39, box: '#2F5BFF', ribbon: '#F6C445', size: 30, mobile: true },
  { left: 55, box: '#F6C445', ribbon: '#D7262E', size: 25, mobile: false },
  { left: 70, box: '#F4F4F5', ribbon: '#1F8A4C', size: 27, mobile: true },
  { left: 86, box: '#9B2C8F', ribbon: '#F4F4F5', size: 24, mobile: false },
]

/** Regalos con su retraso ya calculado. En el celular cae la mitad. */
export const SANTA_GIFTS: readonly Gift[] = GIFTS.map((g) => ({ ...g, delay: Number(passTime(g.left).toFixed(2)) }))
