import { effect, signal } from '@angular/core'

/**
 * Reproduce una lista de cuadros en bucle, como un video: cada cuadro dura `frame.duration` ms.
 * Con `playing` en false se pausa en el cuadro actual (fuera de pantalla no gasta nada).
 * @returns señal con el índice del cuadro actual
 */
export function useTimeline(frames: readonly { duration: number }[], playing: () => boolean) {
  const index = signal(0)
  effect((onCleanup) => {
    if (!playing()) return
    const current = index()
    const id = setTimeout(() => index.set((current + 1) % frames.length), frames[current]!.duration)
    onCleanup(() => clearTimeout(id))
  })
  return index.asReadonly()
}
