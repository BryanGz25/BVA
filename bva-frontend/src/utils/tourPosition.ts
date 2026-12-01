/** Caja en pantalla (como DOMRect, pero simple para poder probarla). */
export type Box = { top: number; left: number; width: number; height: number }

/** Dónde va la tarjeta del recorrido: coordenadas fijas o, en pantallas angostas, abajo de borde a borde. */
export type CardPlacement =
  | { kind: 'sheet' }
  | { kind: 'float'; side: 'below' | 'above' | 'left' | 'right'; top: number; left: number }

const GAP = 16
const MARGIN = 16
/** Ancho bajo el cual la tarjeta va abajo, como hoja, en vez de flotar junto al elemento. */
export const SHEET_BREAKPOINT = 640

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max))

/**
 * Elige dónde mostrar la tarjeta para no tapar el elemento resaltado: debajo, encima,
 * a la izquierda o a la derecha, en ese orden. Si no cabe en ningún lado, va como hoja abajo.
 */
export function placeTourCard(
  target: Box | null,
  card: { width: number; height: number },
  viewport: { width: number; height: number },
): CardPlacement {
  if (!target || viewport.width < SHEET_BREAKPOINT) return { kind: 'sheet' }
  const bottom = target.top + target.height
  const right = target.left + target.width
  const centeredLeft = clamp(target.left + target.width / 2 - card.width / 2, MARGIN, viewport.width - card.width - MARGIN)
  const centeredTop = clamp(target.top + target.height / 2 - card.height / 2, MARGIN, viewport.height - card.height - MARGIN)

  if (viewport.height - bottom >= card.height + GAP + MARGIN) {
    return { kind: 'float', side: 'below', top: bottom + GAP, left: centeredLeft }
  }
  if (target.top >= card.height + GAP + MARGIN) {
    return { kind: 'float', side: 'above', top: target.top - GAP - card.height, left: centeredLeft }
  }
  if (target.left >= card.width + GAP + MARGIN) {
    return { kind: 'float', side: 'left', top: centeredTop, left: target.left - GAP - card.width }
  }
  if (viewport.width - right >= card.width + GAP + MARGIN) {
    return { kind: 'float', side: 'right', top: centeredTop, left: right + GAP }
  }
  return { kind: 'sheet' }
}
