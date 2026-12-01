import { useCallback, useEffect, useRef, useState, type Ref } from 'react'
import { useReducedMotion } from '../context/MotionContext'

/**
 * Recorrido por capítulos: el capítulo activo es el que está en el centro de la pantalla
 * (la persona marca el ritmo con su scroll) y `goTo` lleva a otro con el botón «Continuar».
 * `goTo(count)` lleva al elemento `afterId` (lo que sigue al recorrido).
 */
export function useStory(count: number, afterId: string) {
  const [active, setActive] = useState(0)
  const elements = useRef<(HTMLElement | null)[]>([])
  const reduced = useReducedMotion()

  const register = useCallback(
    (index: number): Ref<HTMLLIElement> =>
      (element) => {
        elements.current[index] = element
      },
    [],
  )

  useEffect(() => {
    if (!('IntersectionObserver' in window)) return undefined
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          const index = elements.current.indexOf(entry.target as HTMLElement)
          if (index >= 0) setActive(index)
        })
      },
      { rootMargin: '-45% 0px -45% 0px' },
    )
    elements.current.slice(0, count).forEach((el) => el && observer.observe(el))
    return () => observer.disconnect()
  }, [count])

  const goTo = useCallback(
    (index: number) => {
      const target = index >= count ? document.getElementById(afterId) : elements.current[index]
      target?.scrollIntoView({ block: index >= count ? 'start' : 'center', behavior: reduced ? 'auto' : 'smooth' })
      if (index < count) setActive(index)
    },
    [count, afterId, reduced],
  )

  return { active, register, goTo }
}
