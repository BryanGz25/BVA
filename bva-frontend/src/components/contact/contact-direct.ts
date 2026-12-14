import { ChangeDetectionStrategy, Component } from '@angular/core'
import { BookingButton } from './booking-button'
import { SITE, hasWhatsapp, whatsappLabel, whatsappUrl } from '../../config/site'
import { booking, contact, layout } from '../../content/es'

/** Correo, WhatsApp y llamada agendada, para quien prefiere no llenar el formulario. */
@Component({
  selector: 'bva-contact-direct',
  imports: [BookingButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'mt-12 block border-t border-line-dark pt-6' },
  template: `
    <p class="text-[0.8rem] font-bold tracking-[0.18em] text-blue-soft uppercase">{{ text.directTitle }}</p>
    <ul class="m-0 mt-3 flex list-none flex-col gap-2 p-0 text-muted-on-dark">
      <li>
        {{ labels.email }}:
        <a [href]="'mailto:' + site.email" class="inline-flex min-h-8 max-w-full items-center text-white wrap-anywhere underline-offset-4">{{ site.email }}</a>
      </li>
      @if (hasWhatsapp) {
        <li>
          {{ labels.whatsapp }}:
          <a [href]="whatsapp" target="_blank" rel="noopener noreferrer" class="inline-flex min-h-8 items-center text-white underline-offset-4">{{ whatsappText }}</a>
        </li>
      }
    </ul>
    @if (site.bookingUrl) {
      <div class="mt-4 flex flex-col items-start gap-3">
        <p class="text-[0.9rem] text-muted-on-dark">{{ bookingText.text }}</p>
        <bva-booking-button [onDark]="true" />
      </div>
    }
  `,
})
export class ContactDirect {
  protected readonly site = SITE
  protected readonly text = contact
  protected readonly labels = layout
  protected readonly bookingText = booking
  protected readonly hasWhatsapp = hasWhatsapp
  protected readonly whatsapp = hasWhatsapp ? whatsappUrl() : ''
  protected readonly whatsappText = hasWhatsapp ? whatsappLabel() : ''
}
