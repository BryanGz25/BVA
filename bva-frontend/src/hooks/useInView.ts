import { useEffect, useRef, useState, type RefObject } from 'react'

type InViewOptions = { rootMargin?: string; once?: boolean }

/**
 * Observa si un elemento está cerca o dentro de la pantalla.
 * `T` es el tipo del elemento que se observa (p. ej. HTMLDivElement).
 */
export function useInView<T extends Element = HTMLElement>({
  rootMargin = '0px',
  once = false,
}: InViewOptions = {}): [RefObject<T>, boolean] {
  const ref = useRef<T>(null)
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const element = ref.current
    if (!element) return undefined
    if (!('IntersectionObserver' in window)) {
      setInView(true)
      return undefined
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true)
          if (once) observer.disconnect()
        } else if (!once) {
          setInView(false)
        }
      },
      { rootMargin },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [rootMargin, once])

  return [ref, inView]
}
