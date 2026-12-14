import { ChangeDetectionStrategy, Component } from '@angular/core'
import { AdminCard } from './admin-card'
import { FilterChips } from '../ui/filter-chips'
import { PanelState } from '../panel/panel-state'
import { useAdminDeletions } from '../../hooks/useAdminDeletions'
import { admin } from '../../content/es'

const DATE = new Intl.DateTimeFormat('es-CR', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
const BTN = 'min-h-9 cursor-pointer rounded-md border px-3 text-xs font-semibold'

/**
 * Bajas de cuenta pedidas por usuarios de empresas (Ley 8968). Datos reales de la API.
 * Completar anonimiza la cuenta y cierra sus sesiones; ambas acciones piden confirmación.
 */
@Component({
  selector: 'bva-admin-deletions',
  imports: [AdminCard, FilterChips, PanelState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <bva-admin-card [title]="text.title" [lead]="text.lead">
      <div class="mb-4">
        <bva-filter-chips [options]="filters" [value]="d.status()" [label]="text.title" (changed)="d.setStatus($any($event))" />
      </div>
      @if (d.error()) {
        <p role="alert" class="mb-4 rounded-md bg-[rgba(196,35,31,0.06)] p-3 text-sm text-error">{{ d.error() }}</p>
      }
      <bva-panel-state [loading]="d.loading()" [error]="false" [empty]="!d.loading() && !d.error() && d.items().length === 0" [emptyText]="text.empty" (retry)="d.reload()" />
      @if (!d.loading() && d.items().length > 0) {
        <ul class="m-0 grid list-none gap-2 p-0">
          @for (r of d.items(); track r.id) {
            @let asking = d.asking()?.id === r.id ? d.asking()!.action : null;
            <li class="flex flex-wrap items-center justify-between gap-3 rounded-md border border-edge p-3 text-sm">
              <div class="flex min-w-0 flex-col gap-0.5">
                <span class="font-semibold wrap-anywhere">{{ r.userEmail ? r.userEmail + ' · ' + (r.tenantName ?? r.tenantId) : text.row('' + r.tenantId, '' + r.userId) }}</span>
                <span class="text-xs text-dim">{{ date(r.createdAt) }}{{ r.reason ? ' · «' + r.reason + '»' : '' }}</span>
              </div>
              @if (r.status !== 'pending') {
                <span class="rounded-full bg-subtle px-2.5 py-0.5 text-xs font-semibold">{{ text.statuses[r.status] }}</span>
              } @else if (asking) {
                <div role="alertdialog" [attr.aria-label]="text.confirm[asking]" class="flex flex-wrap items-center gap-2">
                  <span class="text-xs font-semibold">{{ text.confirm[asking] }}</span>
                  <button type="button" (click)="d.confirm()" [class]="btn + ' border-error bg-error text-white'">{{ text.yes }}</button>
                  <button type="button" (click)="d.cancel()" [class]="btn + ' border-edge'">{{ text.no }}</button>
                </div>
              } @else {
                <div class="flex gap-2">
                  <button type="button" (click)="d.ask(r.id, 'completed')" [class]="btn + ' border-fg hover:bg-fg hover:text-canvas'">{{ text.complete }}</button>
                  <button type="button" (click)="d.ask(r.id, 'rejected')" [class]="btn + ' border-edge hover:border-fg'">{{ text.reject }}</button>
                </div>
              }
            </li>
          }
        </ul>
      }
    </bva-admin-card>
  `,
})
export class AdminDeletions {
  protected readonly text = admin.deletions
  protected readonly btn = BTN
  protected readonly filters: { id: 'pending' | ''; label: string }[] = [
    { id: 'pending', label: admin.deletions.pending },
    { id: '', label: admin.deletions.all },
  ]
  protected readonly d = useAdminDeletions()
  protected date(value: string) {
    return DATE.format(new Date(value))
  }
}
