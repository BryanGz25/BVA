import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core'
import { AdminCard, Badge, StatTiles } from './admin-card'
import { PanelState } from '../panel/panel-state'
import { BTN_LINE, INPUT, Pager, SelectField, formatMoment } from './live-ui'
import { useAdminTickets } from '../../hooks/useAdminTickets'
import { TICKET_PRIORITIES, TICKET_STATUSES } from '../../services/supportService'
import { count } from '../../utils/adminMetrics'
import { adminLive } from '../../content/es'

const text = adminLive.support

/** Bandeja de tickets de las empresas: cifras, filtros, búsqueda y la lista. */
@Component({
  selector: 'bva-ticket-inbox',
  imports: [AdminCard, Badge, StatTiles, PanelState, Pager, SelectField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-6' },
  template: `
    @if (tiles().length) {
      <bva-stat-tiles [items]="tiles()" />
    }
    <bva-admin-card [title]="text.title" [lead]="text.lead(t.list.data()?.firstResponseHours ?? 24)">
      <div class="mb-4 flex flex-wrap items-end gap-3">
        <bva-select-field [label]="text.status" [value]="t.filters().status" (changed)="t.setFilter('status', $event)">
          <option value="active">{{ text.active }}</option>
          @for (s of statuses; track s) {
            <option [value]="s">{{ text.statuses[s] }}</option>
          }
          <option value="">{{ text.all }}</option>
        </bva-select-field>
        <bva-select-field [label]="text.priority" [value]="t.filters().priority" (changed)="t.setFilter('priority', $event)">
          <option value="">{{ text.all }}</option>
          @for (p of priorities; track p) {
            <option [value]="p">{{ text.priorities[p] }}</option>
          }
        </bva-select-field>
        <bva-select-field [label]="text.assigned" [value]="t.filters().assignedTo" (changed)="t.setFilter('assignedTo', $event)">
          <option value="">{{ text.anyone }}</option>
          <option value="me">{{ text.me }}</option>
          <option value="none">{{ text.none }}</option>
        </bva-select-field>
        <form novalidate (submit)="$event.preventDefault(); t.search()" class="flex items-end gap-2">
          <label class="flex flex-col gap-1 text-xs font-semibold">
            {{ text.search }}
            <input type="search" [value]="t.query()" maxlength="80" (input)="t.query.set($any($event.target).value)" [class]="input" />
          </label>
        </form>
      </div>
      <bva-panel-state [loading]="t.list.loading() && !t.list.data()" [error]="t.list.error()" [empty]="!t.list.loading() && !t.list.error() && items().length === 0" [emptyText]="text.empty" (retry)="t.list.reload()" />
      @if (!t.list.error() && items().length > 0) {
        <ul class="m-0 grid list-none gap-3 p-0">
          @for (item of items(); track item.id) {
            <li [class]="'grid gap-2 rounded-lg border p-4 text-sm transition-colors ' + (item.overdue ? 'border-error/50' : 'border-edge')">
              <div class="flex flex-wrap items-start justify-between gap-3">
                <span class="flex min-w-0 flex-col gap-0.5">
                  <span class="font-semibold wrap-break-word">{{ item.number }} · {{ item.subject }}</span>
                  <span class="text-xs text-dim">
                    {{ item.tenant?.name ?? '—' }} · {{ item.requester?.name ?? '—' }} · {{ text.categories[item.category] }} · {{ moment(item.lastMessageAt) }}
                  </span>
                  <span class="text-xs text-dim">{{ text.assigned }}: {{ item.assignee?.name ?? text.unassigned }}{{ item.dueAt ? ' · ' + text.due(moment(item.dueAt)) : '' }}</span>
                </span>
                <span class="flex flex-wrap items-center gap-2">
                  @if (item.overdue) {
                    <bva-badge [label]="text.overdue" />
                  }
                  @if (item.priority !== 'normal') {
                    <bva-badge [label]="text.priorities[item.priority]" />
                  }
                  <bva-badge [label]="text.statuses[item.status]" />
                  <button type="button" [attr.aria-label]="text.openTicket(item.number)" (click)="opened.emit(item.id)" [class]="line">{{ text.view }}</button>
                </span>
              </div>
            </li>
          }
        </ul>
      }
      <bva-pager [page]="t.filters().page" [pages]="t.pages()" (changed)="t.setPage($event)" />
    </bva-admin-card>
  `,
})
export class TicketInbox {
  readonly initial = input<string>()
  readonly opened = output<string>()
  protected readonly text = text
  protected readonly statuses = TICKET_STATUSES
  protected readonly priorities = TICKET_PRIORITIES
  protected readonly input = INPUT
  protected readonly line = BTN_LINE
  protected readonly moment = formatMoment
  protected readonly t = useAdminTickets(() => this.initial())
  protected readonly items = computed(() => this.t.list.data()?.items ?? [])
  protected readonly tiles = computed(() => {
    const c = this.t.list.data()?.counts
    if (!c) return []
    return [
      { label: text.counts.open, value: count(c.open) },
      { label: text.counts.overdue, value: count(c.overdue) },
      { label: text.counts.pending, value: count(c.pending) },
      { label: text.counts.unassigned, value: count(c.unassigned), hint: `${text.counts.mine}: ${count(c.mine)}` },
    ]
  })
}
