import DemoTopbar from './DemoTopbar'
import DemoSidebar from './DemoSidebar'
import DemoStats from './DemoStats'
import DemoBoard from './DemoBoard'
import DemoChart from './DemoChart'
import DemoToast from './DemoToast'
import DemoCursor from './DemoCursor'
import { FRAMES, STATIC_FRAME } from './demoScript'
import { useInView } from '../../../hooks/useInView'
import { useTimeline } from '../../../hooks/useTimeline'
import { useReducedMotion } from '../../../context/MotionContext'

/**
 * La plataforma "en funcionamiento", reproducida en bucle como un video de fondo.
 * Solo corre mientras se ve; con "reducir movimiento" queda en un cuadro fijo.
 */
export default function PlatformDemo({ label }: { label: string }) {
  const [ref, inView] = useInView<HTMLDivElement>({ rootMargin: '100px 0px' })
  const reduced = useReducedMotion()
  const index = useTimeline(FRAMES, { playing: inView && !reduced })
  const frameIndex = reduced ? STATIC_FRAME : index
  const frame = FRAMES[frameIndex]

  return (
    <div
      ref={ref}
      className="pointer-events-none absolute inset-0 grid place-items-center [perspective:1800px]"
      role="img"
      aria-label={label}
    >
      <div
        className="relative w-[min(1180px,94vw)] overflow-hidden rounded-[1.4em] bg-[#0d0d10] text-[clamp(9px,0.95vw,13px)] text-white [box-shadow:0_60px_120px_-40px_rgba(47,91,255,0.45),0_0_0_1px_var(--color-line-dark)] [transform:rotateX(14deg)_scale(1.02)] [transform-origin:50%_40%] max-[760px]:text-[8px] max-[760px]:[transform:rotateX(8deg)]"
        aria-hidden="true"
      >
        <DemoTopbar pressed={frame.click} />
        <div className="grid min-h-[30em] grid-cols-[11em_1fr] max-[760px]:grid-cols-1">
          <DemoSidebar active={frame.menu} />
          <div className="flex flex-col gap-[1em] p-[1.4em]">
            <DemoStats values={frame.stats} />
            <div className="grid flex-1 grid-cols-[2fr_1fr] gap-[1em] max-[760px]:grid-cols-1">
              <DemoBoard column={frame.card} done={frame.done} />
              <DemoChart bars={frame.bars} />
            </div>
          </div>
        </div>
        <DemoToast index={frame.toast} frameKey={frameIndex} />
        <DemoCursor position={frame.cursor} click={frame.click} frameKey={frameIndex} />
      </div>
    </div>
  )
}
