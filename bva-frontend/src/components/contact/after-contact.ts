import { ChangeDetectionStrategy, Component } from '@angular/core'
import { Button } from '../ui/button'
import { BookingButton } from './booking-button'
import { hasWhatsapp, whatsappUrl } from '../../config/site'
import { afterContact as text } from '../../content/es'

/** /contacto: qué pasa después de escribir, en cuánto se responde y cómo hablar ya mismo. */
@Component({
  selector: 'bva-after-contact',
  imports: [Button, BookingButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <section class="bg-mist py-16" aria-labelledby="despues-title">
      <div class="page-container flex flex-col gap-6">
        <div class="flex flex-col gap-2">
          <h2 id="despues-title" class="text-[1.75rem]">{{ text.title }}</h2>
          <p class="font-semibold text-blue-strong">{{ text.response }}</p>
        </div>
        <ol class="m-0 grid list-none grid-cols-3 gap-grid p-0 max-[860px]:grid-cols-1">
          @for (step of text.steps; track step; let index = $index) {
            <li class="flex gap-3 rounded-lg border border-line bg-white p-5">
              <span aria-hidden="true" class="grid size-8 shrink-0 place-items-center rounded-full bg-blue text-[0.85rem] font-bold text-white">{{ index + 1 }}</span>
              <p class="text-[0.95rem]">{{ step }}</p>
            </li>
          }
        </ol>
        <div class="flex flex-wrap gap-3">
          @if (hasWhatsapp) {
            <bva-button [href]="whatsapp">{{ text.whatsappCta }} ↗</bva-button>
          }
          <bva-booking-button />
        </div>
      </div>
    </section>
  `,
})
export class AfterContact {
  protected readonly text = text
  protected readonly hasWhatsapp = hasWhatsapp
  protected readonly whatsapp = hasWhatsapp ? whatsappUrl() : ''
}
