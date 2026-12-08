import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { SectionHeading } from '../ui/section-heading'

/** Cabecera oscura y compacta de las páginas con asistente (vista previa y plan modular). */
@Component({
  selector: 'bva-wizard-hero',
  imports: [SectionHeading],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <section
      class="bg-[radial-gradient(circle_at_85%_0%,rgba(47,91,255,0.28),transparent_45%),var(--color-ink)] pt-[calc(var(--spacing-header)+2rem)] pb-8 text-white max-sm:pt-[calc(var(--spacing-header)+1.25rem)] max-sm:pb-6"
      aria-labelledby="page-title"
    >
      <div class="page-container flex flex-col gap-4 animate-[rise_600ms_var(--ease-brand)_both]">
        <bva-section-heading as="h1" id="page-title" [eyebrow]="eyebrow()" [title]="title()" [lead]="lead()" [onDark]="true" size="lg" />
        <!-- En celular las insignias se ocultan: el asistente queda a la vista antes. -->
        <ul class="m-0 flex list-none flex-wrap gap-2 p-0 max-sm:hidden">
          @for (badge of badges(); track badge) {
            <li class="rounded-full border border-line-dark bg-[rgba(255,255,255,0.04)] px-3.5 py-1.5 text-[0.8rem] font-semibold text-muted-on-dark">
              {{ badge }}
            </li>
          }
        </ul>
      </div>
    </section>
  `,
})
export class WizardHero {
  readonly eyebrow = input.required<string>()
  readonly title = input.required<string>()
  readonly lead = input.required<string>()
  readonly badges = input.required<readonly string[]>()
}
