import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core'
import { LiveTicketDetail } from './live-ticket-detail'
import { TicketInbox } from './ticket-inbox'

/** Soporte: la bandeja (con el filtro de la URL) o un ticket abierto. */
@Component({
  selector: 'bva-live-tickets',
  imports: [LiveTicketDetail, TicketInbox],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    @if (open(); as id) {
      <bva-live-ticket-detail [id]="id" (back)="open.set(null)" (company)="company.emit($event)" />
    } @else {
      <bva-ticket-inbox [initial]="initial()" (opened)="open.set($event)" />
    }
  `,
})
export class LiveTickets {
  readonly initial = input<string>()
  /** Abre la ficha de la empresa del ticket. */
  readonly company = output<string>()
  protected readonly open = signal<string | null>(null)
}
