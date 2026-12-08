import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core'
import { useInView } from '../../hooks/useInView'
import { useReducedMotion } from '../../context/motion'
import type { Stage } from '../../lib/three/stage'
import type { SceneInstance, SceneModule } from '../../lib/three/sceneModule'
import { ENV } from '../../config/env'

/**
 * Carga una escena 3D solo cuando su sección se acerca a la pantalla.
 * La escena recibe `active` (animar o no) y `reduced` (movimiento reducido).
 * Three.js no entra en el paquete inicial: llega con `loader`. Si el navegador no soporta WebGL,
 * muestra el contenido proyectado como respaldo en vez de romper la página.
 */
@Component({
  selector: 'bva-lazy-scene',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'hostClass()', role: 'img', '[attr.aria-label]': 'label()' },
  template: `
    <div #host class="absolute inset-0"></div>
    @if (!ready()) {
      <div class="absolute inset-0"><ng-content /></div>
    }
  `,
})
export class LazyScene {
  readonly loader = input.required<() => Promise<SceneModule>>()
  readonly label = input.required<string>()
  readonly className = input('')
  /** Paso activo de las escenas que lo usan (el proceso de trabajo). */
  readonly activeStep = input<number>()

  private readonly host = viewChild.required<ElementRef<HTMLDivElement>>('host')
  private readonly inView = useInView(() => this.host().nativeElement, { rootMargin: '300px 0px' })
  private readonly reduced = useReducedMotion()
  protected readonly ready = signal(false)
  protected readonly hostClass = computed(() => `block ${this.className()}`.trim())
  private stage: Stage | null = null
  private scene: SceneInstance | null = null
  private started = false

  constructor() {
    const destroyRef = inject(DestroyRef)
    let alive = true
    destroyRef.onDestroy(() => {
      alive = false
      this.stage?.dispose()
    })

    // Descarga la escena la primera vez que su sección se acerca a la pantalla.
    effect(() => {
      if (!this.inView() || this.started) return
      this.started = true
      void this.start(() => alive)
    })

    // Mantiene la escena al día con el movimiento reducido, el paso activo y si está en pantalla.
    effect(() => {
      const props = {
        active: this.inView() && !this.reduced(),
        reduced: this.reduced(),
        activeStep: this.activeStep(),
      }
      untracked(() => this.apply(props))
    })
  }

  private async start(isAlive: () => boolean) {
    try {
      // Stage usa Three.js: se descarga junto con la escena, nunca en la carga inicial.
      const [module, { Stage }] = await Promise.all([this.loader()(), import('../../lib/three/stage')])
      if (!isAlive()) return
      const stage = new Stage(this.host().nativeElement, module.stageOptions)
      const props = {
        active: this.inView() && !this.reduced(),
        reduced: this.reduced(),
        activeStep: this.activeStep(),
      }
      const scene = module.default(stage, props)
      if (scene.update) stage.onFrame(scene.update)
      this.stage = stage
      this.scene = scene
      this.ready.set(true)
      this.apply(props)
    } catch (error) {
      if (ENV.dev) console.warn('[3D] Escena desactivada:', error)
      this.stage?.dispose()
      this.stage = null
      this.ready.set(false)
    }
  }

  private apply(props: { active: boolean; reduced: boolean; activeStep: number | undefined }) {
    if (!this.stage || !this.scene) return
    this.scene.setProps?.(props)
    this.stage.setAlways(props.active)
  }
}
