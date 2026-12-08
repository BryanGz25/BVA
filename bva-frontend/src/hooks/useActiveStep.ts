import { effect, signal } from '@angular/core'
import { IS_BROWSER } from '../utils/browser'

/**
 * Marca como activo el paso que está en el centro de la pantalla.
 * La persona controla el ritmo con su propio scroll. `elements` entrega los pasos en orden.
 */
export function useActiveStep(elements: () => readonly HTMLElement[]) {
  const activeStep = signal(0)
  effect((onCleanup) => {
    const items = elements()
    if (!IS_BROWSER || !items.length || !('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          const index = items.indexOf(entry.target as HTMLElement)
          if (index >= 0) activeStep.set(index)
        })
      },
      { rootMargin: '-45% 0px -45% 0px' },
    )
    items.forEach((element) => observer.observe(element))
    onCleanup(() => observer.disconnect())
  })
  return activeStep
}
