import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { PlayMarker } from '../ui/play-marker'
import type { ServiceEntry } from '../../content/es'

/** Un servicio: nombre, descripción, ejemplos y, si se pide, lista de detalles. */
@Component({
  selector: 'bva-service-item',
  imports: [PlayMarker],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.id]': 'item().id',
    class:
      'group relative grid grid-cols-1 scroll-mt-[calc(var(--spacing-header)+1rem)] gap-2 border-t border-line py-8 pl-8 last:border-b last:border-line',
  },
  template: `
    <!-- Pequeño play de marca que se adelanta al pasar el cursor -->
    <bva-play-marker tone="line" className="absolute top-[2.55rem] left-0 group-hover:translate-x-1.5 group-hover:text-blue" />
    <h3 class="text-[clamp(1.75rem,3.2vw,2.5rem)] font-bold">{{ item().name }}</h3>
    <p class="max-w-xl text-[1.0625rem]">{{ item().text }}</p>
    <p class="text-[0.9375rem] text-muted">{{ item().examples }}</p>
    @if (detailed() && item().details?.length) {
      <ul class="mt-3 mb-0 flex flex-col gap-1 pl-[1.1rem] text-muted">
        @for (detail of item().details; track detail) {
          <li class="marker:text-blue">{{ detail }}</li>
        }
      </ul>
    }
  `,
})
export class ServiceItem {
  readonly item = input.required<ServiceEntry>()
  readonly detailed = input(false)
}
