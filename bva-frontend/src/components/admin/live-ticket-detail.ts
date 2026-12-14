import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core'
import { AdminCard, Badge } from './admin-card'
import { PanelState } from '../panel/panel-state'
import { TicketReply } from './ticket-reply'
import { TicketThread, type ThreadMessage } from './ticket-thread'
import { BTN_LINE, Feedback, SelectField, formatMoment } from './live-ui'
import { useAdminTicket } from '../../hooks/useAdminTickets'
import { TICKET_PRIORITIES, TICKET_STATUSES, type TicketPriority, type TicketStatus } from '../../services/supportService'
import { adminLive } from '../../content/es'

const text = adminLive.support

/** Un ticket: datos, estado, prioridad y responsable, la conversación completa y la respuesta. */
@Component({
  selector: 'bva-live-ticket-detail',
  imports: [AdminCard, Badge, PanelState, TicketReply, TicketThread, Feedback, SelectField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    @if (d.detail.data(); as data) {
      @let ticket = data.ticket;
      <bva-admin-card [title]="ticket.number + ' · ' + ticket.subject" [lead]="text.categories[ticket.category]">
        <button card-actions type="button" (click)="back.emit()" [class]="line">{{ text.back }}</button>
        <div class="grid gap-5">
          <div class="flex flex-wrap items-center gap-2">
            @if (ticket.overdue) {
              <bva-badge [label]="text.overdue" />
            }
            <bva-badge [label]="text.statuses[ticket.status]" />
            @if (ticket.dueAt) {
              <span class="text-xs text-dim">{{ text.due(moment(ticket.dueAt)) }}</span>
            }
          </div>
          <dl class="m-0 grid gap-3 text-sm sm:grid-cols-2 xl:grid-cols-4">
            <div>
              <dt class="text-xs text-dim">{{ text.company }}</dt>
              <dd class="m-0 font-semibold">
                @if (ticket.tenant; as tenant) {
                  <button type="button" (click)="company.emit(tenant.id)" class="cursor-pointer text-left text-blue-strong underline-offset-4 hover:underline dark:text-blue-soft">{{ tenant.name }}</button>
                } @else {
                  —
                }
              </dd>
            </div>
            <div>
              <dt class="text-xs text-dim">{{ text.requester }}</dt>
              <dd class="m-0 wrap-anywhere">{{ ticket.requester ? ticket.requester.name + ' · ' + ticket.requester.email : '—' }}</dd>
            </div>
            <div>
              <dt class="text-xs text-dim">{{ text.created }}</dt>
              <dd class="m-0">{{ moment(ticket.createdAt) }}</dd>
            </div>
            <div>
              <dt class="text-xs text-dim">{{ text.firstResponse }}</dt>
              <dd class="m-0">{{ ticket.firstResponseAt ? moment(ticket.firstResponseAt) : text.waiting }}</dd>
            </div>
          </dl>
          <div class="flex flex-wrap gap-3">
            <bva-select-field [label]="text.status" [value]="ticket.status" [disabled]="d.busy()" (changed)="d.update({ status: asStatus($event) })">
              @for (s of statuses; track s) {
                <option [value]="s">{{ text.statuses[s] }}</option>
              }
            </bva-select-field>
            <bva-select-field [label]="text.priority" [value]="ticket.priority" [disabled]="d.busy()" (changed)="d.update({ priority: asPriority($event) })">
              @for (p of priorities; track p) {
                <option [value]="p">{{ text.priorities[p] }}</option>
              }
            </bva-select-field>
            <bva-select-field [label]="text.assigned" [value]="ticket.assignee?.id ?? ''" [disabled]="d.busy()" (changed)="d.update({ assignedTo: $event || null })">
              <option value="">{{ text.unassigned }}</option>
              @for (p of people(); track p.id) {
                <option [value]="p.id">{{ p.name }}</option>
              }
            </bva-select-field>
          </div>
          <section [attr.aria-label]="text.thread" class="grid gap-2">
            <h3 class="m-0 text-sm font-semibold">{{ text.thread }}</h3>
            <bva-ticket-thread [messages]="thread()" />
          </section>
          @if (ticket.status === 'closed') {
            <p class="m-0 text-sm text-dim">{{ text.closedNote }}</p>
          } @else {
            <bva-ticket-reply [reply]="d" />
          }
          <bva-feedback [state]="d.state()" />
        </div>
      </bva-admin-card>
    } @else {
      <bva-admin-card [title]="text.title">
        <button card-actions type="button" (click)="back.emit()" [class]="line">{{ text.back }}</button>
        <bva-panel-state [loading]="d.detail.loading()" [error]="d.detail.error()" (retry)="d.detail.reload()" />
      </bva-admin-card>
    }
  `,
})
export class LiveTicketDetail {
  readonly id = input.required<string>()
  readonly back = output<void>()
  readonly company = output<string>()
  protected readonly text = text
  protected readonly statuses = TICKET_STATUSES
  protected readonly priorities = TICKET_PRIORITIES
  protected readonly line = BTN_LINE
  protected readonly moment = formatMoment
  protected readonly d = useAdminTicket(() => this.id())
  /** Responsables posibles; si el actual ya no está en la lista, se agrega para no perderlo. */
  protected readonly people = computed(() => {
    const list = this.d.assignees.data() ?? []
    const current = this.d.detail.data()?.ticket.assignee
    return current && !list.some((p) => p.id === current.id) ? [current, ...list] : list
  })
  protected readonly thread = computed<ThreadMessage[]>(() =>
    (this.d.detail.data()?.messages ?? []).map((m) => ({
      ...m,
      tag: m.internal ? text.internalTag : undefined,
      side: m.author === 'admin' ? 'end' : 'start',
      who: m.authorName ?? (m.author === 'admin' ? text.bva : '—'),
    })),
  )
  protected asStatus(value: string) {
    return value as TicketStatus
  }
  protected asPriority(value: string) {
    return value as TicketPriority
  }
}
