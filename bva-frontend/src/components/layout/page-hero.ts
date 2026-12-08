import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { SectionHeading } from '../ui/section-heading'
import { VideoBackdrop } from '../ui/video-backdrop'
import type { SiteVideo } from '../../config/videos'

/**
 * Cabecera oscura de las páginas internas: eyebrow, título (h1) y descripción.
 * Con `video` (ver config/videos.ts) muestra un video de fondo. El contenido proyectado
 * (botones) va debajo del título.
 */
@Component({
  selector: 'bva-page-hero',
  imports: [SectionHeading, VideoBackdrop],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <section [class]="sectionClass()" aria-labelledby="page-title">
      @if (video(); as clip) {
        <bva-video-backdrop [video]="clip" veil="left" />
      }
      <div class="page-container relative z-1 flex flex-col gap-8 animate-[rise_600ms_var(--ease-brand)_both]">
        <bva-section-heading as="h1" id="page-title" [eyebrow]="eyebrow()" [title]="title()" [lead]="lead()" [onDark]="true" />
        <div class="flex flex-wrap gap-3 empty:hidden"><ng-content /></div>
      </div>
    </section>
  `,
})
export class PageHero {
  readonly eyebrow = input<string>()
  readonly title = input.required<string>()
  readonly lead = input<string>()
  readonly video = input<SiteVideo>()
  /** Más bajo, para páginas de consulta (legales, seguimiento) donde lo importante va debajo. */
  readonly compact = input(false)
  protected readonly sectionClass = computed(
    () =>
      `relative flex ${this.compact() ? 'min-h-[min(44svh,420px)] pb-12' : 'min-h-[min(78svh,720px)] pb-16'} items-center overflow-hidden bg-[linear-gradient(180deg,rgba(10,10,11,0.45),rgba(10,10,11,0.85))] pt-[calc(var(--spacing-header)+4rem)] text-white`,
  )
}
