/**
 * Fracción (0..1) recorrida de una sección alta con contenido "sticky".
 * 0 = la parte superior de la sección toca el borde superior de la ventana.
 * 1 = la parte inferior de la sección toca el borde inferior de la ventana.
 */
export function scrollFraction(rect: { top: number; height: number }, viewportHeight: number): number {
  const travel = rect.height - viewportHeight
  if (travel <= 0) return rect.top <= 0 ? 1 : 0
  return clamp01(-rect.top / travel)
}

export const clamp01 = (value: number) => Math.min(1, Math.max(0, value))
