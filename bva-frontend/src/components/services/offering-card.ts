import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { Button } from '../ui/button'
import { PATHS } from '../../routing/paths'
import type { OfferingEntry } from '../../content/es'

/** Página interactiva de cada tipo: vista previa de la blanca y armado del plan de la modular. */
const PREVIEW_PATHS: Readonly<Record<string, string>> = {
  blanca: PATHS.blankPreview,
  modular: PATHS.modularPlan,
}

/** Tarjeta de un tipo de página (blanca o modular): resumen, para quién es y sus puntos clave. */
@Component({
  selector: 'bva-offering-card',
  imports: [Button],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.id]': 'item().id',
    '[class]': 'hostClass()',
  },
  template: `
    <span [class]="'w-fit rounded-full px-3 py-1 text-xs font-bold tracking-[0.14em] uppercase ' + (featured() ? 'bg-blue text-white' : 'bg-mist text-blue-strong')">
      {{ item().tag }}
    </span>
    <h3 class="text-[clamp(1.75rem,3vw,2.25rem)] font-bold">{{ item().name }}</h3>
    <p [class]="featured() ? 'text-muted-on-dark' : 'text-muted'">{{ item().summary }}</p>
    <p class="text-[0.9375rem] font-semibold">{{ item().audience }}</p>
    <ul class="m-0 flex flex-1 list-none flex-col gap-2 p-0">
      @for (point of item().points; track point) {
        <li class="flex gap-3">
          <span aria-hidden="true" class="mt-[0.55rem] size-1.5 shrink-0 rounded-full bg-blue"></span>
          <span [class]="featured() ? 'text-muted-on-dark' : 'text-muted'">{{ point }}</span>
        </li>
      }
    </ul>
    @if (previewTo() && item().previewCta) {
      <bva-button [to]="previewTo()" className="mt-2 w-full">{{ item().previewCta }}</bva-button>
    }
    <bva-button
      [to]="contact"
      [variant]="previewTo() ? 'secondary' : 'primary'"
      [onDark]="featured()"
      [className]="previewTo() ? 'w-full' : 'mt-2 w-full'"
    >
      {{ item().cta }}
    </bva-button>
  `,
})
export class OfferingCard {
  readonly item = input.required<OfferingEntry>()
  readonly featured = input(false)
  protected readonly contact = PATHS.contact
  protected readonly previewTo = computed(() => PREVIEW_PATHS[this.item().id])
  protected readonly hostClass = computed(
    () =>
      `flex scroll-mt-[calc(var(--spacing-header)+1rem)] flex-col gap-5 rounded-lg border p-8 max-[520px]:p-6 ${this.featured() ? 'border-blue bg-ink text-white' : 'border-line bg-white text-ink'}`,
  )
}
