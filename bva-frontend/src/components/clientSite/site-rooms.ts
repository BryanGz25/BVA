import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { clientSite, type SiteExtras } from '../../content/es'
import type { SiteDemo } from '../../hooks/useSiteDemo'
import type { SiteStyle } from './siteStyles'

/** Módulo de turismo: habitaciones o cabinas con precio por noche y reserva. */
@Component({
  selector: 'bva-site-rooms',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': '"flex flex-col gap-6 bg-white " + style().section' },
  template: `
    <div class="flex flex-col gap-2">
      <p [class]="style().title">{{ text.title }}</p>
      <p class="text-[0.9rem] text-muted">{{ text.lead }}</p>
    </div>
    <ul class="m-0 grid list-none gap-3 p-0 @2xl:grid-cols-3">
      @for (r of extras().rooms; track r.name; let i = $index) {
        @let booked = demo().rooms().includes(r.name);
        <li [class]="'flex flex-col overflow-hidden ' + style().card">
          <span aria-hidden="true" class="block aspect-16/10 bg-[linear-gradient(135deg,var(--pv-accent),#0a0a0b_140%)] opacity-90" [style.filter]="'hue-rotate(' + i * 18 + 'deg)'"></span>
          <div class="flex flex-1 flex-col gap-2 p-4">
            <p class="font-semibold text-ink">{{ r.name }}</p>
            <p class="text-[0.8rem] text-muted">{{ r.detail }}</p>
            <div class="mt-auto flex items-center justify-between gap-3 pt-2">
              <span class="text-[0.9rem] font-bold text-ink">{{ r.price }} <span class="text-[0.75rem] font-normal text-muted">{{ text.perNight }}</span></span>
              <button type="button" (click)="demo().bookRoom(r.name)" [class]="'min-h-8 cursor-pointer px-3 text-[0.75rem] font-semibold ' + (booked ? 'text-success' : style().button)">
                {{ booked ? text.booked : text.book }}
              </button>
            </div>
          </div>
        </li>
      }
    </ul>
  `,
})
export class SiteRooms {
  readonly style = input.required<SiteStyle>()
  readonly demo = input.required<SiteDemo>()
  readonly extras = input.required<SiteExtras>()
  protected readonly text = clientSite.rooms
}
