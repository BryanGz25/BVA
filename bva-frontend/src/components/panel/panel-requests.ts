import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { AdminCard } from '../admin/admin-card'
import { PanelState } from './panel-state'
import { CrmRequestActions } from '../crm/crm-request-actions'
import { PanelRequestFollowUp } from './panel-request-follow-up'
import { BTN_LINE } from '../admin/live-ui'
import { usePanelRequests } from '../../hooks/usePanelData'
import { useRequestList } from '../../hooks/useRequestFollowUp'
import { panel, panelExtras } from '../../content/es'

const DATE = new Intl.DateTimeFormat('es-CR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
const TONE: Record<string, string> = {
  new: 'bg-[rgba(47,91,255,0.1)] text-blue-strong dark:text-blue-soft',
  in_progress: 'bg-[rgba(245,158,11,0.15)] text-[#92400e]',
  won: 'bg-[rgba(15,118,110,0.12)] text-success',
}
const NAV = 'min-h-10 cursor-pointer rounded-md border border-edge px-3 font-semibold disabled:opacity-40'

/**
 * Solicitudes que dejaron los clientes en la página de la empresa. En computadora es una tabla;
 * en celular, una tarjeta por solicitud (sin desplazarse de lado).
 */
@Component({
  selector: 'bva-panel-requests',
  imports: [AdminCard, PanelState, CrmRequestActions, PanelRequestFollowUp],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <bva-admin-card [title]="text.title" [lead]="text.lead">
      <bva-panel-state [loading]="r.loading()" [error]="r.error()" [empty]="!r.loading() && !r.error() && items().length === 0" [emptyText]="text.empty" (retry)="r.reload()" />
      @if (!r.loading() && !r.error() && items().length > 0) {
        <ul class="m-0 grid list-none gap-3 p-0">
          @for (item of items(); track item.id) {
            <li class="grid gap-2 rounded-md border border-edge p-4 md:grid-cols-[9rem_14rem_minmax(0,1fr)_auto] md:items-start md:gap-4">
              <span class="text-xs text-dim">{{ date(item.createdAt) }}</span>
              <span class="flex min-w-0 flex-col text-sm">
                <span class="font-semibold">{{ item.name }}</span>
                <a [href]="'mailto:' + item.email" class="break-all text-blue-strong dark:text-blue-soft">{{ item.email }}</a>
                @if (item.phone) {
                  <span class="text-dim">{{ item.phone }}</span>
                }
              </span>
              <p class="text-sm wrap-break-word text-fg">{{ item.message }}</p>
              <span class="flex flex-col items-start gap-1 md:items-end">
                <span [class]="'rounded-full px-2.5 py-0.5 text-xs font-semibold ' + tone(item.status)">{{ statusLabel(item.status) }}</span>
                <span class="font-mono text-[0.7rem] text-dim">{{ item.code }}</span>
                <button
                  type="button"
                  [attr.aria-expanded]="follow.open() === '' + item.id"
                  [attr.aria-label]="(follow.open() === '' + item.id ? extras.close : extras.manage) + ' ' + item.name"
                  (click)="follow.toggle('' + item.id)"
                  [class]="line"
                >{{ follow.open() === '' + item.id ? extras.close : extras.manage }}</button>
              </span>
              @if (follow.open() === '' + item.id) {
                <bva-panel-request-follow-up [id]="item.id" (status)="follow.setStatus($event.id, $event.status)" />
              }
              @if (canConvert()) {
                <div class="md:col-span-4"><bva-crm-request-actions [id]="item.id" /></div>
              }
            </li>
          }
        </ul>
        @if (r.pages() > 1) {
          <nav [attr.aria-label]="text.page(r.page(), r.pages())" class="mt-4 flex items-center justify-between gap-3 text-sm">
            <button type="button" [disabled]="r.page() <= 1" (click)="r.setPage(r.page() - 1)" [class]="nav">← {{ text.prev }}</button>
            <span class="text-dim">{{ text.page(r.page(), r.pages()) }}</span>
            <button type="button" [disabled]="r.page() >= r.pages()" (click)="r.setPage(r.page() + 1)" [class]="nav">{{ text.next }} →</button>
          </nav>
        }
      }
    </bva-admin-card>
  `,
})
export class PanelRequests {
  readonly canConvert = input(false)
  protected readonly text = panel.requests
  protected readonly extras = panelExtras.requests
  protected readonly line = BTN_LINE
  protected readonly nav = NAV
  protected readonly r = usePanelRequests()
  protected readonly follow = useRequestList()
  protected readonly items = computed(() =>
    (this.r.data()?.items ?? []).map((i) => ({ ...i, status: this.follow.statuses()[String(i.id)] ?? i.status })),
  )
  protected readonly date = (v: string) => DATE.format(new Date(v))
  protected readonly tone = (s: string) => TONE[s] ?? 'bg-subtle text-dim'
  protected readonly statusLabel = (s: string) => (panel.requests.statuses as Record<string, string>)[s] ?? s
}
