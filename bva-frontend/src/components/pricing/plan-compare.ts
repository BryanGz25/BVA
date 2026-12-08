import { ChangeDetectionStrategy, Component } from '@angular/core'
import { Button } from '../ui/button'
import { SectionHeading } from '../ui/section-heading'
import { PlanCompareTable } from './plan-compare-table'
import { FinancingNote } from './financing-note'
import { MONTHLY_CAP } from '../../config/pricing'
import { PATHS } from '../../routing/paths'
import { formatColones, startingPrice } from '../../utils/pricing'
import { planCompare as text } from '../../content/es'

/** Portada: precios «desde» y comparación de página blanca, modular y a la medida. */
@Component({
  selector: 'bva-plan-compare',
  imports: [Button, SectionHeading, PlanCompareTable, FinancingNote],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <section id="precios" class="scroll-mt-header bg-white py-24 max-[860px]:py-16" aria-labelledby="precios-title">
      <div class="page-container flex flex-col gap-10">
        <bva-section-heading id="precios-title" [eyebrow]="text.eyebrow" [title]="text.title" [lead]="text.lead" />
        <ul class="m-0 grid list-none grid-cols-3 gap-grid p-0 max-[860px]:grid-cols-1">
          @for (column of columns; track column.id) {
            <li class="flex flex-col gap-3 rounded-lg border border-line bg-white p-6">
              <h3 class="text-[1.2rem]">{{ text.columns[column.id] }}</h3>
              <p class="font-display text-[1.4rem] font-bold text-blue-strong">{{ column.price }}</p>
              <bva-button [to]="column.to" [variant]="column.id === 'modular' ? 'primary' : 'secondary'" className="mt-auto">{{ text.ctas[column.id] }} →</bva-button>
            </li>
          }
        </ul>
        <bva-plan-compare-table />
        <bva-financing-note />
        <p class="text-[0.85rem] text-muted">{{ text.capHint(cap) }} {{ text.note }}</p>
      </div>
    </section>
  `,
})
export class PlanCompare {
  protected readonly text = text
  protected readonly cap = formatColones(MONTHLY_CAP)
  protected readonly columns = [
    { id: 'blanca', to: PATHS.blankPreview, price: text.from(formatColones(startingPrice('blanca'))) },
    { id: 'modular', to: PATHS.modularPlan, price: text.from(formatColones(startingPrice('modular'))) },
    { id: 'medida', to: PATHS.customIdea, price: text.quote },
  ] as const
}
