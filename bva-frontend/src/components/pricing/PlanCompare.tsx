import Button from '../ui/Button'
import SectionHeading from '../ui/SectionHeading'
import PlanCompareTable from './PlanCompareTable'
import FinancingNote from './FinancingNote'
import { MONTHLY_CAP } from '../../config/pricing'
import { PATHS } from '../../routing/paths'
import { formatColones, startingPrice } from '../../utils/pricing'
import { planCompare as text } from '../../content/es'

const COLUMNS = [
  { id: 'blanca', to: PATHS.blankPreview, price: text.from(formatColones(startingPrice('blanca'))) },
  { id: 'modular', to: PATHS.modularPlan, price: text.from(formatColones(startingPrice('modular'))) },
  { id: 'medida', to: PATHS.customIdea, price: text.quote },
] as const

/** Portada: precios «desde» y comparación de página blanca, modular y a la medida. */
export default function PlanCompare() {
  return (
    <section id="precios" className="scroll-mt-header bg-white py-24 max-[860px]:py-16" aria-labelledby="precios-title">
      <div className="page-container flex flex-col gap-10">
        <SectionHeading id="precios-title" eyebrow={text.eyebrow} title={text.title} lead={text.lead} />
        <ul className="m-0 grid list-none grid-cols-3 gap-grid p-0 max-[860px]:grid-cols-1">
          {COLUMNS.map((column) => (
            <li key={column.id} className="flex flex-col gap-3 rounded-lg border border-line bg-white p-6">
              <h3 className="text-[1.2rem]">{text.columns[column.id]}</h3>
              <p className="font-display text-[1.4rem] font-bold text-blue-strong">{column.price}</p>
              <Button to={column.to} variant={column.id === 'modular' ? 'primary' : 'secondary'} className="mt-auto">
                {text.ctas[column.id]} →
              </Button>
            </li>
          ))}
        </ul>
        <PlanCompareTable />
        <FinancingNote />
        <p className="text-[0.85rem] text-muted">
          {text.capHint(formatColones(MONTHLY_CAP))} {text.note}
        </p>
      </div>
    </section>
  )
}
