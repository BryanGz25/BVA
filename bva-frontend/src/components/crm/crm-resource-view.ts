import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { AdminCard } from '../admin/admin-card'
import { PanelState } from '../panel/panel-state'
import { StatusMessage } from '../ui/status-message'
import { useCrmResource } from '../../hooks/useCrmResource'
import { crm } from '../../content/es'
import type { CrmResource } from '../../utils/crm'
import { actionsFor, canDo } from '../../utils/crmAccess'
import type { TenantRole } from '../../services/tenantPanelService'
import { CrmFunnel } from './crm-funnel'
import { CrmLowStock } from './crm-low-stock'
import { CrmOpenPanel } from './crm-open-panel'
import { CrmPager } from './crm-pager'
import { CrmRowItem } from './crm-row-item'
import { CrmToolbar } from './crm-toolbar'

/**
 * Lista de un módulo con búsqueda, filtros, estados de carga, error y vacío, y sus acciones.
 * El resumen de arriba (embudo, stock bajo) se vuelve a crear cuando se guarda un cambio.
 */
@Component({
  selector: 'bva-crm-resource-view',
  imports: [AdminCard, PanelState, StatusMessage, CrmFunnel, CrmLowStock, CrmOpenPanel, CrmPager, CrmRowItem, CrmToolbar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <bva-admin-card [title]="text().title" [lead]="text().lead">
      <div class="grid gap-4 p-0.5">
        @if (role() === 'viewer') {
          <p class="rounded-md bg-subtle p-3 text-sm text-dim">{{ crmText.readOnly }}</p>
        }
        <!-- Se vuelve a crear al guardar un cambio, para refrescar el resumen. -->
        @for (v of [state.version()]; track v) {
          @switch (extra()) {
            @case ('funnel') { <bva-crm-funnel /> }
            @case ('lowStock') { <bva-crm-low-stock /> }
          }
        }
        <bva-crm-toolbar [resource]="resource()" [state]="state" [canCreate]="canCreate()" />
        <bva-status-message [tone]="state.notice()?.tone ?? 'neutral'">{{ state.notice()?.message }}</bva-status-message>
        <bva-crm-open-panel [resource]="resource()" [state]="state" />
        <bva-panel-state [loading]="loading()" [error]="error()" [empty]="!loading() && !error() && items().length === 0" [emptyText]="text().empty" (retry)="state.list.reload()" />
        @if (!loading() && !error() && items().length > 0) {
          @if (state.list.data()?.total !== undefined) {
            <p class="text-xs text-dim">{{ crmText.count(state.list.data()!.total!) }}</p>
          }
          <ul class="m-0 grid list-none gap-3 p-0">
            @for (row of items(); track row.id) {
              <bva-crm-row-item [resource]="resource()" [row]="row" [actions]="actions(row)" (act)="state.run($event, row)" />
            }
          </ul>
          <bva-crm-pager [page]="state.filters().page" [pages]="state.list.data()?.pages ?? 1" (changed)="state.setPage($event)" />
        }
      </div>
    </bva-admin-card>
  `,
})
export class CrmResourceView {
  readonly resource = input.required<CrmResource>()
  readonly role = input.required<TenantRole>()
  /** Resumen que se muestra arriba de la lista. */
  readonly extra = input<'funnel' | 'lowStock' | null>(null)
  protected readonly crmText = crm
  protected readonly state = useCrmResource(() => this.resource())
  protected readonly text = computed(() => crm.resources[this.resource().key])
  protected readonly loading = this.state.list.loading
  protected readonly error = this.state.list.error
  protected readonly items = computed(() => this.state.list.data()?.items ?? [])
  protected readonly canCreate = computed(() => {
    const create = this.resource().create
    return Boolean(create && canDo(this.role(), create.access))
  })
  protected readonly actions = (row: Parameters<typeof actionsFor>[2]) => actionsFor(this.resource(), this.role(), row)
}
