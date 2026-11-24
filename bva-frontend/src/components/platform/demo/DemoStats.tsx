import { memo } from 'react'
import { platform } from '../../../content/es'

const colones = new Intl.NumberFormat('es-CR', {
  style: 'currency',
  currency: 'CRC',
  maximumFractionDigits: 0,
})

const format = (value: number, index: number) => (index === 2 ? colones.format(value) : String(value))

/** Indicadores: al cambiar un valor, el número entra con un pequeño destello. */
function DemoStatsBase({ values }: { values: number[] }) {
  return (
    <div className="grid grid-cols-3 gap-[1em]">
      {platform.demo.stats.map((label, index) => (
        <div key={label} className="flex flex-col gap-[0.3em] rounded-[0.8em] border border-line-dark bg-ink-soft px-[1em] py-[0.9em]">
          <span className="text-[0.85em] text-muted-on-dark">{label}</span>
          <span key={values[index]} className="animate-tick font-display text-[1.6em] font-bold">
            {format(values[index], index)}
          </span>
        </div>
      ))}
    </div>
  )
}

const DemoStats = memo(DemoStatsBase)
export default DemoStats
