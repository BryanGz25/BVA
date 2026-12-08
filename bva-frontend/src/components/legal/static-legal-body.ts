import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { NgTemplateOutlet } from '@angular/common'
import type { TemplateRef } from '@angular/core'
import { legal, type LegalDoc } from '../../content/es'

/** Texto fijo del sitio: resumen en palabras simples, índice y secciones. Rige si no hay versión publicada. */
@Component({
  selector: 'bva-static-legal-body',
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <section
      aria-labelledby="legal-summary"
      class="flex flex-col gap-3 rounded-lg border border-[rgba(47,91,255,0.25)] bg-[rgba(47,91,255,0.05)] p-6"
    >
      <h2 id="legal-summary" class="text-xl font-bold">{{ doc().summaryTitle }}</h2>
      <ul class="m-0 flex list-none flex-col gap-2 p-0">
        @for (point of doc().summary; track point) {
          <li class="flex gap-3">
            <span aria-hidden="true" class="font-bold text-blue">✓</span>
            <span>{{ point }}</span>
          </li>
        }
      </ul>
    </section>
    <nav [attr.aria-label]="text.contents" class="rounded-lg border border-line p-6">
      <h2 class="mb-3 text-[0.8rem] font-semibold tracking-[0.12em] text-muted uppercase">{{ text.contents }}</h2>
      <ol class="m-0 grid list-none grid-cols-2 gap-x-6 gap-y-1 p-0 text-[0.925rem] max-sm:grid-cols-1">
        @for (section of doc().sections; track section.id) {
          <li><a [href]="'#' + section.id" class="underline-offset-[3px]">{{ section.title }}</a></li>
        }
      </ol>
    </nav>
    @for (section of doc().sections; track section.id) {
      <section [id]="section.id" class="flex scroll-mt-[calc(var(--spacing-header)+1.5rem)] flex-col gap-3">
        <h2 class="text-xl font-bold">{{ section.title }}</h2>
        @for (paragraph of section.paragraphs; track paragraph) {
          <p>{{ paragraph }}</p>
        }
        @if (section.list) {
          <ul class="m-0 flex list-disc flex-col gap-1.5 pl-6">
            @for (item of section.list; track item) {
              <li>{{ item }}</li>
            }
          </ul>
        }
        @if (afterSectionId() === section.id && after(); as tpl) {
          <ng-container *ngTemplateOutlet="tpl" />
        }
      </section>
    }
  `,
})
export class StaticLegalBody {
  readonly doc = input.required<LegalDoc>()
  /** Id de la sección después de la cual va el contenido extra. */
  readonly afterSectionId = input<string>()
  readonly after = input<TemplateRef<unknown> | null>(null)
  protected readonly text = legal
}
