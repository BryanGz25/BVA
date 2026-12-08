import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, effect, inject, input, viewChild } from '@angular/core'
import type { Stage } from '../../lib/three/stage'
import type { SceneInstance } from '../../lib/three/sceneModule'
import { useReducedMotion } from '../../context/motion'
import { hasWebGL } from '../../utils/webgl'
import { shouldSaveResources } from '../../utils/device'
import { ENV } from '../../config/env'
import { IS_BROWSER } from '../../utils/browser'

/**
 * Fondo fijo detrás de todo el sitio: se ve a través de las secciones oscuras. La escena 3D solo
 * se descarga con `scene` (páginas de marketing), cuando el navegador queda libre y si no se pidió
 * ahorrar datos ni falta memoria. En los demás casos queda el degradado de CSS.
 */
@Component({
  selector: 'bva-site-background',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class:
      'fixed inset-0 z-[-1] pointer-events-none bg-ink bg-[radial-gradient(60rem_40rem_at_80%_10%,rgba(47,91,255,0.18),transparent_70%),radial-gradient(50rem_40rem_at_0%_100%,rgba(47,91,255,0.12),transparent_70%)] [&_canvas]:animate-[fade-in_1.4s_ease-out_both]',
    'aria-hidden': 'true',
  },
  template: `<div #canvasHost class="size-full"></div>`,
})
export class SiteBackground {
  readonly scene = input.required<boolean>()
  private readonly canvasHost = viewChild.required<ElementRef<HTMLDivElement>>('canvasHost')
  private readonly reduced = useReducedMotion()

  constructor() {
    let stage: Stage | null = null
    let instance: SceneInstance | null = null
    let idle: number | undefined
    let loading = false

    const teardown = () => {
      stage?.dispose()
      stage = null
      instance = null
    }
    inject(DestroyRef).onDestroy(() => {
      cancel()
      teardown()
    })
    const cancel = () => {
      if (idle === undefined || !IS_BROWSER) return
      const cancelIdle = window.cancelIdleCallback ?? clearTimeout
      cancelIdle(idle)
      idle = undefined
    }

    const mount = async () => {
      if (loading || stage) return
      loading = true
      try {
        // Stage usa Three.js: se descarga junto con la escena, nunca en la carga inicial.
        const [module, { Stage }] = await Promise.all([import('./scenes/background-scene'), import('../../lib/three/stage')])
        if (!this.scene()) return
        stage = new Stage(this.canvasHost().nativeElement, module.stageOptions)
        instance = module.default(stage, { active: !this.reduced(), reduced: this.reduced() })
        if (instance.update) stage.onFrame(instance.update)
        stage.setAlways(!this.reduced())
      } catch (error) {
        if (ENV.dev) console.warn('[3D] Escena desactivada:', error)
        teardown()
      } finally {
        loading = false
      }
    }

    // Escena solo en páginas de marketing, con el navegador libre y sin ahorro de datos.
    effect(() => {
      const wanted = this.scene()
      cancel()
      if (!wanted) {
        teardown()
        return
      }
      if (!IS_BROWSER || shouldSaveResources() || !hasWebGL() || stage) return
      const schedule = window.requestIdleCallback ?? ((callback: () => void) => setTimeout(callback, 600))
      idle = schedule(() => void mount(), { timeout: 2000 }) as number
    })

    // El movimiento reducido pausa la animación sin quitar el fondo.
    effect(() => {
      const reduced = this.reduced()
      instance?.setProps?.({ active: !reduced, reduced })
      stage?.setAlways(!reduced)
    })
  }
}
