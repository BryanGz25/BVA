import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { Button } from '../ui/button'
import { SITE } from '../../config/site'
import { booking } from '../../content/es'

/** «Agendar una llamada»: abre la agenda configurada. Sin VITE_BOOKING_URL no se muestra. */
@Component({
  selector: 'bva-booking-button',
  imports: [Button],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (url) {
      <bva-button [href]="url" variant="secondary" [onDark]="onDark()" [className]="className()">{{ text.cta }} ↗</bva-button>
    }
  `,
})
export class BookingButton {
  readonly onDark = input(false)
  readonly className = input('')
  protected readonly url = SITE.bookingUrl
  protected readonly text = booking
}
