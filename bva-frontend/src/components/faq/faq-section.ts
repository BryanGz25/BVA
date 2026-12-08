import { ChangeDetectionStrategy, Component } from '@angular/core'
import { RouterLink } from '@angular/router'
import { SectionHeading } from '../ui/section-heading'
import { useJsonLd } from '../../hooks/useJsonLd'
import { PATHS } from '../../routing/paths'
import { faqJsonLd } from '../../utils/seo'
import { faq as text } from '../../content/es'

/** Preguntas frecuentes (desplegables nativos) con sus datos estructurados FAQPage. */
@Component({
  selector: 'bva-faq-section',
  imports: [RouterLink, SectionHeading],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <section id="preguntas" class="scroll-mt-header bg-white py-24 max-[860px]:py-16" aria-labelledby="preguntas-title">
      <div class="page-container grid grid-cols-12 items-start gap-x-grid gap-y-8">
        <div class="col-[1/span_4] flex flex-col gap-4 max-[960px]:col-span-full">
          <bva-section-heading id="preguntas-title" [eyebrow]="text.eyebrow" [title]="text.title" size="lg" />
          <p class="text-muted">
            {{ text.more }}
            <a [routerLink]="contact" class="font-semibold text-blue-strong">{{ text.moreCta }}</a>
          </p>
        </div>
        <div class="col-[6/span_7] flex flex-col gap-3 max-[960px]:col-span-full">
          @for (item of text.items; track item.q) {
            <details class="group rounded-md border border-line bg-white">
              <summary class="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-3 font-semibold">
                {{ item.q }}
                <span aria-hidden="true" class="text-[1.4rem] text-blue transition-transform group-open:rotate-45">+</span>
              </summary>
              <p class="px-5 pb-5 text-muted">{{ item.a }}</p>
            </details>
          }
        </div>
      </div>
    </section>
  `,
})
export class FaqSection {
  protected readonly text = text
  protected readonly contact = PATHS.contact

  constructor() {
    useJsonLd('ld-faq', () => faqJsonLd(text.items))
  }
}
