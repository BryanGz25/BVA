import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import type { PublishedLegal } from '../../services/legalService'
import { legalParagraphs } from '../../utils/legalText'

/** Texto de la versión publicada desde /admin (texto plano: un párrafo por cada línea en blanco). */
@Component({
  selector: 'bva-published-legal-body',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <section [attr.aria-label]="doc().title" class="flex flex-col gap-3">
      <h2 class="text-xl font-bold">{{ doc().title }}</h2>
      @for (paragraph of paragraphs(); track $index) {
        <p class="whitespace-pre-line">{{ paragraph }}</p>
      }
    </section>
  `,
})
export class PublishedLegalBody {
  readonly doc = input.required<PublishedLegal>()
  protected readonly paragraphs = computed(() => legalParagraphs(this.doc().body))
}
