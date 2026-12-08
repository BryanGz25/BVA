import { effect, signal } from '@angular/core'
import { IS_BROWSER } from '../utils/browser'

type InViewOptions = { rootMargin?: string; once?: boolean }

/**
 * Observa si un elemento está cerca o dentro de la pantalla. `target` entrega el elemento
 * (por ejemplo, `() => box()?.nativeElement` con un viewChild); se vuelve a observar si cambia.
 */
export function useInView(target: () => Element | null | undefined, { rootMargin = '0px', once = false }: InViewOptions = {}) {
  const inView = signal(false)
  effect((onCleanup) => {
    const element = target()
    if (!element || !IS_BROWSER) return
    if (!('IntersectionObserver' in window)) {
      inView.set(true)
      return
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return
        if (entry.isIntersecting) {
          inView.set(true)
          if (once) observer.disconnect()
        } else if (!once) {
          inView.set(false)
        }
      },
      { rootMargin },
    )
    observer.observe(element)
    onCleanup(() => observer.disconnect())
  })
  return inView.asReadonly()
}
