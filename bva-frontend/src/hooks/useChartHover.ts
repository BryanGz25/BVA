import { useCallback, useState } from 'react'

/**
 * Punto activo de un gráfico: con el cursor, el dedo o el teclado (flechas en el área enfocada).
 * null = ninguno (no se muestra el detalle).
 */
export function useChartHover(total: number) {
  const [active, setActive] = useState<number | null>(null)
  const onKeyDown = useCallback(
    (event: { key: string; preventDefault: () => void }) => {
      if (total === 0) return
      const moves: Record<string, (i: number) => number> = {
        ArrowRight: (i) => Math.min(total - 1, i + 1),
        ArrowLeft: (i) => Math.max(0, i - 1),
        Home: () => 0,
        End: () => total - 1,
      }
      const move = moves[event.key]
      if (!move) return
      event.preventDefault()
      setActive((i) => move(i ?? total - 1))
    },
    [total],
  )
  const clear = useCallback(() => setActive(null), [])
  return { active, setActive, onKeyDown, clear }
}
