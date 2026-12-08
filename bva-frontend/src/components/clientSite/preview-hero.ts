import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { NgTemplateOutlet } from '@angular/common'
import { coverImage, type Draft } from '../../utils/blankPreview'
import type { SiteLayout } from '../../utils/siteModel'
import { SITE_STYLES } from './siteStyles'

const TITLE = 'font-(family-name:--pv-font) leading-[1.06] font-bold tracking-[-0.02em] wrap-break-word'
const FADE = 'size-full object-cover animate-[fade-in_600ms_ease-out_both]'
const PLACEHOLDER =
  'block size-full bg-[radial-gradient(circle_at_80%_20%,rgba(255,255,255,0.22),transparent_45%),linear-gradient(135deg,var(--pv-accent),#0a0a0b_130%)]'

/**
 * Portada del sitio del cliente en tres estilos: clásico (foto de fondo con el texto encima),
 * moderno (texto y foto lado a lado) y editorial (título grande centrado y foto ancha debajo).
 */
@Component({
  selector: 'bva-preview-hero',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <ng-template #media>
      @if (src(); as s) {
        @for (k of [s]; track k) {
          <img [src]="k" alt="" [class]="fade" />
        }
      } @else {
        <span aria-hidden="true" [class]="placeholder"></span>
      }
    </ng-template>
    <ng-template #cta>
      @if (draft().ctaLabel) {
        <span [class]="'mt-2 inline-flex min-h-11 items-center px-5 text-[0.9rem] font-semibold ' + style().button">{{ draft().ctaLabel }}</span>
      }
    </ng-template>
    @switch (layout()) {
      @case ('moderno') {
        <div class="grid items-center gap-8 bg-white px-5 py-12 @2xl:grid-cols-2 @2xl:px-10 @2xl:py-16">
          <div class="flex flex-col items-start gap-4">
            <p [class]="title + ' text-[clamp(1.9rem,6cqi,3.1rem)] text-ink'">{{ draft().headline || '—' }}</p>
            @if (draft().lead) {
              <p class="text-[0.95rem] leading-relaxed text-muted">{{ draft().lead }}</p>
            }
            <ng-container *ngTemplateOutlet="cta" />
          </div>
          <div class="aspect-4/3 overflow-hidden rounded-4xl shadow-[0_30px_60px_-30px_rgba(10,10,11,0.5)]">
            <ng-container *ngTemplateOutlet="media" />
          </div>
        </div>
      }
      @case ('editorial') {
        <div class="flex flex-col gap-8 bg-[#faf9f6] px-5 pt-14 @2xl:px-14 @2xl:pt-20">
          <div class="mx-auto flex max-w-160 flex-col items-center gap-4 text-center">
            <span [class]="style().eyebrow">{{ draft().name }}</span>
            <p [class]="title + ' text-[clamp(2.1rem,7cqi,3.8rem)] text-ink'">{{ draft().headline || '—' }}</p>
            @if (draft().lead) {
              <p class="text-[0.95rem] leading-relaxed text-muted">{{ draft().lead }}</p>
            }
            <ng-container *ngTemplateOutlet="cta" />
          </div>
          <div class="aspect-21/9 overflow-hidden"><ng-container *ngTemplateOutlet="media" /></div>
        </div>
      }
      @default {
        <div class="relative isolate overflow-hidden bg-ink px-5 py-14 text-white @2xl:px-10 @2xl:py-24">
          <div class="absolute inset-0 -z-10"><ng-container *ngTemplateOutlet="media" /></div>
          @if (src()) {
            <span aria-hidden="true" class="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(10,10,11,0.85),rgba(10,10,11,0.45))]"></span>
          }
          <div class="flex max-w-136 flex-col items-start gap-4">
            <p [class]="title + ' text-[clamp(1.75rem,6cqi,3rem)]'">{{ draft().headline || '—' }}</p>
            @if (draft().lead) {
              <p class="text-[0.95rem] leading-relaxed text-[rgba(255,255,255,0.82)]">{{ draft().lead }}</p>
            }
            <ng-container *ngTemplateOutlet="cta" />
          </div>
        </div>
      }
    }
  `,
  imports: [NgTemplateOutlet],
})
export class PreviewHero {
  readonly draft = input.required<Draft>()
  readonly coverUrl = input<string | null>(null)
  readonly layout = input<SiteLayout>('clasico')
  protected readonly title = TITLE
  protected readonly fade = FADE
  protected readonly placeholder = PLACEHOLDER
  protected readonly style = computed(() => SITE_STYLES[this.layout()])
  protected readonly src = computed(() => {
    const draft = this.draft()
    return draft.cover === 'propia' ? this.coverUrl() : coverImage(draft.cover, draft.template)
  })
}
