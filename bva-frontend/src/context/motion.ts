import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core'
import { AccessibilityService } from './accessibility'

const QUERY = '(prefers-reduced-motion: reduce)'

/**
 * Un solo oyente de "reducir movimiento" para todo el sitio (antes cada escena creaba el suyo).
 * Vale el ajuste del sistema o el del botón de accesibilidad del sitio. Las escenas 3D y las
 * animaciones leen `reduced()`.
 */
@Injectable({ providedIn: 'root' })
export class MotionService {
  private readonly system = signal(false)
  private readonly accessibility = inject(AccessibilityService)
  readonly reduced = computed(() => this.system() || this.accessibility.prefs().motion)

  constructor() {
    const media = typeof window !== 'undefined' ? window.matchMedia?.(QUERY) : undefined
    if (!media) return
    this.system.set(media.matches)
    const onChange = () => this.system.set(media.matches)
    media.addEventListener('change', onChange)
    inject(DestroyRef).onDestroy(() => media.removeEventListener('change', onChange))
  }
}

/** true si la persona pidió reducir el movimiento (en su sistema o con el botón de accesibilidad). */
export const useReducedMotion = () => inject(MotionService).reduced
