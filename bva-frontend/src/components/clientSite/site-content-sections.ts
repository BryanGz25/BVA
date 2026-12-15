import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { clientSite, type SiteExtras } from '../../content/es'
import { galleryImages, isExampleTestimonial } from '../../utils/siteModel'
import type { SiteStyle } from './siteStyles'

/** "Nosotros": historia del negocio y tres puntos fuertes. */
@Component({
  selector: 'bva-site-about',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': '"grid gap-6 bg-white @2xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] " + style().section' },
  template: `
    <div class="flex flex-col gap-3">
      <span [class]="style().eyebrow">{{ text.aboutEyebrow }}</span>
      <p [class]="style().title">{{ extras().about.title }}</p>
      <p class="leading-relaxed text-muted">{{ extras().about.text }}</p>
    </div>
    <ul class="m-0 flex list-none flex-col justify-center gap-2.5 p-0">
      @for (h of extras().about.highlights; track h) {
        <li [class]="'flex items-center gap-3 p-3.5 text-[0.9rem] font-semibold text-ink ' + style().card">
          <span aria-hidden="true" class="grid size-6 shrink-0 place-items-center rounded-full bg-(--pv-accent) text-[0.7rem] text-(--pv-on-accent)">✓</span>
          {{ h }}
        </li>
      }
    </ul>
  `,
})
export class SiteAbout {
  readonly extras = input.required<SiteExtras>()
  readonly style = input.required<SiteStyle>()
  protected readonly text = clientSite
}

/** Opiniones de clientes con su calificación. */
@Component({
  selector: 'bva-site-testimonials',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': '"flex flex-col gap-6 " + style().alt + " " + style().section' },
  template: `
    <p [class]="style().title">{{ text.testimonialsTitle }}</p>
    <ul class="m-0 grid list-none gap-3 p-0 @2xl:grid-cols-3">
      @for (t of extras().testimonials; track t.name) {
        <li [class]="'flex flex-col gap-3 bg-white p-5 ' + style().card">
          <div class="flex items-center justify-between gap-2">
            <span [attr.aria-label]="text.starsLabel" class="text-[0.85rem] tracking-[0.15em] text-[#f59e0b]">★★★★★</span>
            @if (isExample(t.text)) {
              <span class="rounded-full border border-line bg-mist px-2 py-0.5 text-[0.7rem] font-bold tracking-wide text-muted uppercase">{{ text.exampleBadge }}</span>
            }
          </div>
          <p class="text-[0.9rem] leading-relaxed text-ink">«{{ t.text }}»</p>
          <p class="mt-auto text-[0.8rem] font-semibold text-muted">{{ t.name }}</p>
        </li>
      }
    </ul>
  `,
})
export class SiteTestimonials {
  readonly extras = input.required<SiteExtras>()
  readonly style = input.required<SiteStyle>()
  protected readonly text = clientSite
  protected isExample(text: string) {
    return isExampleTestimonial(text)
  }
}

/** Galería de fotos del negocio. */
@Component({
  selector: 'bva-site-gallery',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': '"flex flex-col gap-6 bg-white " + style().section' },
  template: `
    <p [class]="style().title">{{ text.galleryTitle }}</p>
    <ul class="m-0 grid list-none grid-cols-2 gap-2.5 p-0 @3xl:grid-cols-4">
      @for (caption of extras().gallery; track caption; let i = $index) {
        <li class="group relative aspect-square overflow-hidden rounded-md bg-mist">
          @if (images()[i]; as src) {
            <img [src]="src" [alt]="caption" loading="lazy" class="size-full object-cover transition-transform duration-520 group-hover:scale-105" />
          } @else {
            <span class="block size-full bg-[linear-gradient(135deg,var(--pv-accent),#0a0a0b)]"></span>
          }
          <span class="absolute inset-x-0 bottom-0 bg-[linear-gradient(0deg,rgba(10,10,11,0.75),transparent)] px-3 py-2 text-[0.75rem] font-semibold text-white">{{ caption }}</span>
        </li>
      }
    </ul>
  `,
})
export class SiteGallery {
  readonly extras = input.required<SiteExtras>()
  readonly style = input.required<SiteStyle>()
  readonly template = input('')
  protected readonly text = clientSite
  protected readonly images = computed(() => galleryImages(this.extras().gallery.length, this.template()))
}

/** Preguntas frecuentes que se abren y cierran. */
@Component({
  selector: 'bva-site-faq',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': '"flex flex-col gap-5 " + style().alt + " " + style().section' },
  template: `
    <p [class]="style().title">{{ text.faqTitle }}</p>
    <div class="flex flex-col gap-2">
      @for (f of extras().faq; track f.q) {
        <details [class]="'group bg-white px-4 py-3 ' + style().card">
          <summary class="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold text-ink [&::-webkit-details-marker]:hidden">
            {{ f.q }}
            <span aria-hidden="true" class="text-(--pv-accent) transition-transform duration-200 group-open:rotate-45">+</span>
          </summary>
          <p class="mt-2 text-[0.9rem] leading-relaxed text-muted">{{ f.a }}</p>
        </details>
      }
    </div>
  `,
})
export class SiteFaq {
  readonly extras = input.required<SiteExtras>()
  readonly style = input.required<SiteStyle>()
  protected readonly text = clientSite
}

/** Novedades o blog (plan Premium). */
@Component({
  selector: 'bva-site-news',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': '"flex flex-col gap-6 bg-white " + style().section' },
  template: `
    <p [class]="style().title">{{ text.newsTitle }}</p>
    <ul class="m-0 grid list-none gap-3 p-0 @2xl:grid-cols-2">
      @for (n of extras().news; track n.title) {
        <li [class]="'flex flex-col gap-2 p-5 ' + style().card">
          <span [class]="style().eyebrow">{{ n.date }}</span>
          <p class="font-(family-name:--pv-font) text-[1.15rem] font-bold text-ink">{{ n.title }}</p>
          <p class="text-[0.9rem] text-muted">{{ n.text }}</p>
        </li>
      }
    </ul>
  `,
})
export class SiteNews {
  readonly extras = input.required<SiteExtras>()
  readonly style = input.required<SiteStyle>()
  protected readonly text = clientSite
}
