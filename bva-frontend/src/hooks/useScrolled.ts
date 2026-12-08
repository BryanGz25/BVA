import { DestroyRef, inject, signal } from '@angular/core'
import { IS_BROWSER } from '../utils/browser'

/**
 * true cuando la página se desplazó más de `offset` píxeles.
 * Lee el scroll una vez por fotograma (requestAnimationFrame), no en cada evento.
 */
export function useScrolled(offset = 24) {
  const scrolled = signal(typeof window !== 'undefined' ? window.scrollY > offset : false)
  let frame = 0
  const update = () => {
    frame = 0
    scrolled.set(window.scrollY > offset)
  }
  const onScroll = () => {
    if (!frame) frame = requestAnimationFrame(update)
  }
  if (IS_BROWSER) {
    window.addEventListener('scroll', onScroll, { passive: true })
    inject(DestroyRef).onDestroy(() => {
      window.removeEventListener('scroll', onScroll)
      if (frame) cancelAnimationFrame(frame)
    })
  }
  return scrolled.asReadonly()
}
