import { ChangeDetectionStrategy, Component, ElementRef, computed, input, viewChild } from '@angular/core'
import { DemoBoard, DemoChart, DemoCursor, DemoSidebar, DemoStats, DemoToast, DemoTopbar } from './demo-parts'
import { FRAMES, STATIC_FRAME } from './demoScript'
import { useInView } from '../../../hooks/useInView'
import { useTimeline } from '../../../hooks/useTimeline'
import { useReducedMotion } from '../../../context/motion'

/**
 * La plataforma "en funcionamiento", reproducida en bucle como un video de fondo.
 * Solo corre mientras se ve; con "reducir movimiento" queda en un cuadro fijo.
 */
@Component({
  selector: 'bva-platform-demo',
  imports: [DemoTopbar, DemoSidebar, DemoStats, DemoBoard, DemoChart, DemoToast, DemoCursor],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <div #root class="pointer-events-none absolute inset-0 grid place-items-center perspective-[1800px]" role="img" [attr.aria-label]="label()">
      <div
        class="relative w-[min(1180px,94vw)] origin-[50%_40%] transform-[rotateX(14deg)_scale(1.02)] overflow-hidden rounded-[1.4em] bg-[#0d0d10] text-[clamp(9px,0.95vw,13px)] text-white [box-shadow:0_60px_120px_-40px_rgba(47,91,255,0.45),0_0_0_1px_var(--color-line-dark)] max-[760px]:transform-[rotateX(8deg)] max-[760px]:text-[8px]"
        aria-hidden="true"
      >
        <bva-demo-topbar [pressed]="frame().click" />
        <div class="grid min-h-[30em] grid-cols-[11em_minmax(0,1fr)] max-[760px]:grid-cols-1">
          <bva-demo-sidebar [active]="frame().menu" />
          <div class="flex flex-col gap-[1em] p-[1.4em]">
            <bva-demo-stats [values]="frame().stats" />
            <div class="grid flex-1 grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-[1em] max-[760px]:grid-cols-1">
              <bva-demo-board [column]="frame().card" [done]="frame().done" />
              <bva-demo-chart [bars]="frame().bars" />
            </div>
          </div>
        </div>
        <bva-demo-toast [index]="frame().toast" [frameKey]="frameIndex()" />
        <bva-demo-cursor [position]="frame().cursor" [click]="frame().click" [frameKey]="frameIndex()" />
      </div>
    </div>
  `,
})
export class PlatformDemo {
  readonly label = input.required<string>()
  private readonly root = viewChild<ElementRef<HTMLElement>>('root')
  private readonly reduced = useReducedMotion()
  private readonly inView = useInView(() => this.root()?.nativeElement, { rootMargin: '100px 0px' })
  private readonly index = useTimeline(FRAMES, () => this.inView() && !this.reduced())
  protected readonly frameIndex = computed(() => (this.reduced() ? STATIC_FRAME : this.index()))
  protected readonly frame = computed(() => FRAMES[this.frameIndex()]!)
}
