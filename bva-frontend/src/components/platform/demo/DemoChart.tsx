import { memo } from 'react'
import { platform } from '../../../content/es'
import { DEMO_COLUMN_TITLE } from './demoStyles'

/** Gráfica de barras de la semana: las barras crecen cuando entran ventas nuevas. */
function DemoChartBase({ bars }: { bars: number[] }) {
  return (
    <div className="flex flex-col gap-[0.8em] rounded-[0.8em] border border-line-dark bg-[rgba(24,24,27,0.6)] p-[1em] max-[760px]:hidden">
      <span className={DEMO_COLUMN_TITLE}>{platform.demo.chartTitle}</span>
      <div className="grid min-h-[9em] flex-1 grid-cols-7 items-end gap-[0.5em]">
        {bars.map((height, index) => (
          <span key={platform.demo.days[index]} className="flex h-full flex-col items-center justify-end gap-[0.4em]">
            <span
              className="h-[8em] w-full origin-bottom rounded-[0.35em_0.35em_0.15em_0.15em] bg-[linear-gradient(180deg,var(--color-blue-soft),var(--color-blue))] transition-transform duration-[1100ms] ease-brand"
              style={{ transform: `scaleY(${height})` }}
            />
            <span className="text-[0.75em] text-muted-on-dark">{platform.demo.days[index]}</span>
          </span>
        ))}
      </div>
    </div>
  )
}

const DemoChart = memo(DemoChartBase)
export default DemoChart
