import { ChangeDetectionStrategy, Component, computed } from '@angular/core'
import { AdminCard, Badge } from '../admin/admin-card'
import { PanelState } from './panel-state'
import { PanelTicket } from './panel-ticket'
import { SelectInput } from '../ui/select-input'
import { TextArea } from '../ui/text-area'
import { TextInput } from '../ui/text-input'
import { BTN_LINE, BTN_MAIN, Feedback, Pager, SelectField, formatMoment } from '../admin/live-ui'
import { useMyTickets } from '../../hooks/useSupportTickets'
import { TICKET_CATEGORIES, TICKET_STATUSES, type NewTicket, type TicketCategory } from '../../services/supportService'
import { panel } from '../../content/es'

const text = panel.support

/** Soporte de BVA desde el panel de la empresa: abrir un ticket y seguir la conversación. */
@Component({
  selector: 'bva-panel-support',
  imports: [AdminCard, Badge, PanelState, PanelTicket, SelectInput, TextArea, TextInput, Feedback, Pager, SelectField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-6' },
  template: `
    <bva-admin-card [title]="text.title" [lead]="text.lead">
      <form novalidate (submit)="$event.preventDefault(); s.submit()" class="grid gap-4">
        <h3 class="m-0 text-sm font-semibold">{{ text.newTitle }}</h3>
        <bva-text-input id="ticket-subject" name="subject" [label]="text.subject" [maxlength]="160" [value]="s.form().subject" (valueChange)="s.change('subject', $event)" />
        <div class="grid gap-4 sm:grid-cols-2">
          <bva-select-input id="ticket-category" [label]="text.category" [value]="s.form().category" [options]="categories" (valueChange)="s.change('category', asCategory($event))" />
          <bva-select-input id="ticket-priority" [label]="text.priority" [value]="s.form().priority" [options]="priorities" (valueChange)="s.change('priority', asPriority($event))" />
        </div>
        <bva-text-area id="ticket-body" name="body" [label]="text.body" [rows]="5" [value]="s.form().body" (valueChange)="s.change('body', $event)" />
        <p class="-mt-2 text-xs text-dim">{{ text.bodyHelp }}</p>
        <div class="flex flex-wrap items-center gap-3">
          <button type="submit" [disabled]="s.busy()" [class]="main + ' min-h-10'">{{ s.busy() ? text.sending : text.send }}</button>
          <bva-feedback [state]="s.state()" />
        </div>
      </form>
    </bva-admin-card>

    <bva-admin-card [title]="text.listTitle">
      <div class="mb-4 flex">
        <bva-select-field [label]="text.filter" [value]="s.status()" (changed)="s.filter($event)">
          <option value="">{{ text.all }}</option>
          @for (status of statuses; track status) {
            <option [value]="status">{{ text.statuses[status] }}</option>
          }
        </bva-select-field>
      </div>
      <bva-panel-state [loading]="s.list.loading() && !s.list.data()" [error]="s.list.error()" [empty]="!s.list.loading() && !s.list.error() && items().length === 0" [emptyText]="text.empty" (retry)="s.list.reload()" />
      @if (!s.list.error() && items().length > 0) {
        <ul class="m-0 grid list-none gap-3 p-0">
          @for (ticket of items(); track ticket.id) {
            @let open = s.open() === ticket.id;
            <li class="grid gap-2 rounded-lg border border-edge p-4 text-sm">
              <div class="flex flex-wrap items-start justify-between gap-3">
                <span class="flex min-w-0 flex-col gap-0.5">
                  <span class="font-semibold wrap-break-word">{{ ticket.number }} · {{ ticket.subject }}</span>
                  <span class="text-xs text-dim">{{ text.categories[ticket.category] }} · {{ moment(ticket.lastMessageAt) }}{{ ticket.requesterName ? ' · ' + text.by(ticket.requesterName) : '' }}</span>
                </span>
                <span class="flex items-center gap-2">
                  <bva-badge [label]="text.statuses[ticket.status]" />
                  <button type="button" [attr.aria-expanded]="open" [attr.aria-label]="(open ? text.hide : text.show) + ' ' + ticket.number" (click)="s.open.set(open ? null : ticket.id)" [class]="line">
                    {{ open ? text.hide : text.show }}
                  </button>
                </span>
              </div>
              @if (open) {
                <bva-panel-ticket [id]="ticket.id" (changed)="s.list.reload()" />
              }
            </li>
          }
        </ul>
      }
      <bva-pager [page]="s.page()" [pages]="s.pages()" (changed)="s.page.set($event)" />
    </bva-admin-card>
  `,
})
export class PanelSupport {
  protected readonly text = text
  protected readonly statuses = TICKET_STATUSES
  protected readonly categories = TICKET_CATEGORIES.map((value) => ({ value, label: text.categories[value] }))
  protected readonly priorities = (['low', 'normal', 'high'] as const).map((value) => ({ value, label: text.priorities[value] }))
  protected readonly main = BTN_MAIN
  protected readonly line = BTN_LINE
  protected readonly moment = formatMoment
  protected readonly s = useMyTickets()
  protected readonly items = computed(() => this.s.list.data()?.items ?? [])
  protected asCategory(value: string) {
    return value as TicketCategory
  }
  protected asPriority(value: string) {
    return value as NewTicket['priority']
  }
}
