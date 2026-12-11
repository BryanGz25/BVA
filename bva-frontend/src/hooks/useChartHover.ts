import { signal } from '@angular/core'

/**
 * Punto activo de un gráfico: con el cursor, el dedo o el teclado (flechas en el área enfocada).
 * null = ninguno (no se muestra el detalle). `total` es una función porque llega por entrada.
 */
export function useChartHover(total: () => number) {
  const active = signal<number | null>(null)
  const onKeyDown = (event: KeyboardEvent) => {
    const n = total()
    if (n === 0) return
    const moves: Record<string, (i: number) => number> = {
      ArrowRight: (i) => Math.min(n - 1, i + 1),
      ArrowLeft: (i) => Math.max(0, i - 1),
      Home: () => 0,
      End: () => n - 1,
    }
    const move = moves[event.key]
    if (!move) return
    event.preventDefault()
    active.update((i) => move(i ?? n - 1))
  }
  return { active, onKeyDown, clear: () => active.set(null) }
}
