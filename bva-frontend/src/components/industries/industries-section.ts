import { ChangeDetectionStrategy, Component } from '@angular/core'
import { SectionHeading } from '../ui/section-heading'
import { Reveal } from '../ui/reveal'
import { HOME_ANCHORS } from '../../routing/paths'
import { industries } from '../../content/es'

/** Sección "Para quién": tipos de negocio en una cuadrícula con revelado escalonado. */
@Component({
  selector: 'bva-industries-section',
  imports: [SectionHeading, Reveal],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <section [id]="anchor" class="bg-white py-32" aria-labelledby="negocios-title">
      <div class="page-container">
        <bva-section-heading id="negocios-title" [eyebrow]="text.eyebrow" [title]="text.title" [lead]="text.lead" />
        <ul class="m-0 mt-16 grid list-none grid-cols-3 gap-x-8 p-0 max-[860px]:grid-cols-2 max-[520px]:grid-cols-1">
          @for (item of text.items; track item.name; let index = $index) {
            <li bvaReveal [revealDelay]="(index % 3) * 60" class="border-t border-line pt-6 pb-12">
              <h3 class="text-[1.375rem] font-bold">{{ item.name }}</h3>
              <p class="mt-2 text-muted">{{ item.text }}</p>
            </li>
          }
        </ul>
      </div>
    </section>
  `,
})
export class IndustriesSection {
  protected readonly anchor = HOME_ANCHORS.industries
  protected readonly text = industries
}
