import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { ServiceItem } from './service-item'
import type { ServiceEntry } from '../../content/es'

/** Lista de servicios. Con `detailed` muestra también los puntos de cada uno (página /servicios). */
@Component({
  selector: 'bva-service-list',
  imports: [ServiceItem],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'list', class: 'col-[6/span_7] m-0 block list-none p-0 max-[860px]:col-span-full' },
  template: `
    @for (item of items(); track item.id) {
      <bva-service-item role="listitem" [item]="item" [detailed]="detailed()" />
    }
  `,
})
export class ServiceList {
  readonly items = input.required<readonly ServiceEntry[]>()
  readonly detailed = input(false)
}
