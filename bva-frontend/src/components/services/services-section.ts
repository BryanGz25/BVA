import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { SectionHeading } from '../ui/section-heading'
import { ServiceList } from './service-list'
import { HOME_ANCHORS } from '../../routing/paths'
import { services } from '../../content/es'

/** Sección "Qué hacemos": título fijo a la izquierda y lista de servicios a la derecha. */
@Component({
  selector: 'bva-services-section',
  imports: [SectionHeading, ServiceList],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <section [id]="anchor" class="bg-white py-32 max-[860px]:py-24" aria-labelledby="servicios-title">
      <div class="page-container grid grid-cols-12 gap-x-grid gap-y-8">
        <bva-section-heading
          id="servicios-title"
          [eyebrow]="text.eyebrow"
          [title]="text.title"
          [lead]="text.lead"
          className="sticky top-[calc(var(--spacing-header)+2rem)] col-[1/span_4] self-start max-[860px]:static max-[860px]:col-span-full"
        />
        <bva-service-list [items]="text.items" [detailed]="detailed()" />
      </div>
    </section>
  `,
})
export class ServicesSection {
  readonly detailed = input(false)
  protected readonly anchor = HOME_ANCHORS.services
  protected readonly text = services
}
