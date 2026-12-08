import { ChangeDetectionStrategy, Component } from '@angular/core'
import { OfferingCard } from './offering-card'
import { SectionHeading } from '../ui/section-heading'
import { offerings } from '../../content/es'

/** Los dos tipos de página que ofrece BVA: la blanca (general) y la modular (a la medida). */
@Component({
  selector: 'bva-offerings-section',
  imports: [OfferingCard, SectionHeading],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <section class="bg-white py-32 max-[860px]:py-24" aria-labelledby="tipos-title">
      <div class="page-container flex flex-col gap-12">
        <bva-section-heading id="tipos-title" [eyebrow]="text.eyebrow" [title]="text.title" [lead]="text.lead" />
        <div class="grid grid-cols-2 gap-grid max-[860px]:grid-cols-1">
          @for (item of text.items; track item.id; let index = $index) {
            <bva-offering-card [item]="item" [featured]="index === 1" />
          }
        </div>
      </div>
    </section>
  `,
})
export class OfferingsSection {
  protected readonly text = offerings
}
