import { effect, signal } from '@angular/core'
import { useReducedMotion } from '../context/motion'
import { IS_BROWSER } from '../utils/browser'

/**
 * Recorrido por capítulos: el capítulo activo es el que está en el centro de la pantalla
 * (la persona marca el ritmo con su scroll) y `goTo` lleva a otro con el botón «Continuar».
 * `goTo(count)` lleva al elemento `afterId` (lo que sigue al recorrido).
 * `chapters` entrega los elementos de cada capítulo (por ejemplo con viewChildren).
 */
export function useStory(count: number, afterId: string, chapters: () => readonly (HTMLElement | undefined)[]) {
  const active = signal(0)
  const reduced = useReducedMotion()

  effect((onCleanup) => {
    const elements = chapters().slice(0, count)
    if (!IS_BROWSER || !('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          const index = elements.indexOf(entry.target as HTMLElement)
          if (index >= 0) active.set(index)
        })
      },
      { rootMargin: '-45% 0px -45% 0px' },
    )
    elements.forEach((el) => el && observer.observe(el))
    onCleanup(() => observer.disconnect())
  })

  const goTo = (index: number) => {
    const target = index >= count ? document.getElementById(afterId) : chapters()[index]
    target?.scrollIntoView({ block: index >= count ? 'start' : 'center', behavior: reduced() ? 'auto' : 'smooth' })
    if (index < count) active.set(index)
  }

  return { active: active.asReadonly(), goTo }
}
