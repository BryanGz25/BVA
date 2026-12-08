import { ChangeDetectionStrategy, Component, computed, contentChild, input, TemplateRef } from '@angular/core'
import { NgTemplateOutlet } from '@angular/common'
import { RouterLink, RouterLinkActive } from '@angular/router'
import { PageHero } from '../layout/page-hero'
import { PublishedLegalBody } from './published-legal-body'
import { StaticLegalBody } from './static-legal-body'
import { LEGAL_LINKS } from '../../config/navigation'
import { PATHS } from '../../routing/paths'
import { legal, type LegalDoc } from '../../content/es'
import type { PublishedLegal } from '../../services/legalService'

const DAY = new Intl.DateTimeFormat('es-CR', { day: 'numeric', month: 'long', year: 'numeric' })
const TAB =
  'inline-flex min-h-10 items-center rounded-full border px-4 text-[0.875rem] font-semibold no-underline transition-colors duration-160 ease-brand'

/**
 * Página de un documento legal: pestañas entre documentos, resumen en palabras simples,
 * índice con enlaces a cada sección y el texto completo. El contenido extra va en un
 * `<ng-template #after>` y se muestra tras la sección `afterSectionId`.
 */
@Component({
  selector: 'bva-legal-document',
  imports: [NgTemplateOutlet, RouterLink, RouterLinkActive, PageHero, PublishedLegalBody, StaticLegalBody],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <bva-page-hero [compact]="true" [eyebrow]="doc().eyebrow" [title]="title()" [lead]="lead()" />
    <div class="bg-white shadow-[0_0_0_100vmax_var(--color-white)] [clip-path:inset(0_-100vmax)]">
      <article class="mx-auto flex w-full max-w-205 flex-col gap-10 px-gutter pt-12 pb-32 leading-[1.7] [&_a]:text-blue-strong">
        <nav [attr.aria-label]="text.navLabel">
          <ul class="m-0 flex list-none flex-wrap gap-2 p-0">
            @for (item of links; track item.to) {
              <li>
                <a
                  [routerLink]="item.to"
                  [class]="tab"
                  routerLinkActive="border-ink bg-ink text-white!"
                  #rla="routerLinkActive"
                  [class.border-line]="!rla.isActive"
                  [class.text-ink!]="!rla.isActive"
                  [class.hover:bg-mist]="!rla.isActive"
                >
                  {{ item.label }}
                </a>
              </li>
            }
          </ul>
        </nav>
        @if (published(); as doc) {
          <bva-published-legal-body [doc]="doc" />
          @if (after(); as tpl) {
            <ng-container *ngTemplateOutlet="tpl" />
          }
        } @else {
          <bva-static-legal-body [doc]="doc()" [afterSectionId]="afterSectionId()" [after]="after() ?? null" />
        }
        <footer class="flex flex-col gap-3 border-t border-line pt-6 text-muted">
          <p>{{ text.questions }}</p>
          <p class="rounded-md bg-mist p-4 text-[0.875rem]">{{ text.reviewNotice }}</p>
          <p><a [routerLink]="paths.home">{{ text.backHome }}</a></p>
        </footer>
      </article>
    </div>
  `,
})
export class LegalDocument {
  readonly title = input.required<string>()
  readonly doc = input.required<LegalDoc>()
  /** Versión publicada desde /admin: si existe, rige y reemplaza al texto fijo. */
  readonly published = input<PublishedLegal | null>(null)
  readonly afterSectionId = input<string>()
  protected readonly after = contentChild<TemplateRef<unknown>>('after')
  protected readonly text = legal
  protected readonly links = LEGAL_LINKS
  protected readonly paths = PATHS
  protected readonly tab = TAB
  protected readonly lead = computed(() => {
    const published = this.published()
    return published ? legal.publishedLead(published.version, DAY.format(new Date(published.publishedAt))) : legal.updatedAt
  })
}
