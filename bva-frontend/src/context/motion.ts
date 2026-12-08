import { DestroyRef, Injectable, inject, signal } from '@angular/core'

const QUERY = '(prefers-reduced-motion: reduce)'

/**
 * Un solo oyente de "reducir movimiento" para todo el sitio (antes cada escena creaba el suyo).
 * Las escenas 3D y las animaciones leen `reduced()`.
 */
@Injectable({ providedIn: 'root' })
export class MotionService {
  readonly reduced = signal(false)

  constructor() {
    const media = typeof window !== 'undefined' ? window.matchMedia?.(QUERY) : undefined
    if (!media) return
    this.reduced.set(media.matches)
    const onChange = () => this.reduced.set(media.matches)
    media.addEventListener('change', onChange)
    inject(DestroyRef).onDestroy(() => media.removeEventListener('change', onChange))
  }
}

/** true si la persona pidió reducir el movimiento en su sistema. */
export const useReducedMotion = () => inject(MotionService).reduced.asReadonly()
