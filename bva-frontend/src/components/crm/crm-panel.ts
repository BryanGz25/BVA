import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core'
import { PanelState } from '../panel/panel-state'
import { appointments, bookings, properties, services, staff } from '../../config/crm/agenda'
import { customers, leads } from '../../config/crm/clients'
import { orders, products, receivables } from '../../config/crm/commerce'
import { dispatches, drivers, vehicles } from '../../config/crm/logistics'
import { socialPosts } from '../../config/crm/social'
import { wahaRules } from '../../config/crm/waha'
import { crm } from '../../content/es'
import type { TenantRole } from '../../services/tenantPanelService'
import type { CrmResource } from '../../utils/crm'
import type { CrmTab } from '../../utils/crmTabs'
import { CrmAvailability } from './crm-availability'
import { CrmBusinessHours } from './crm-business-hours'
import { CrmPlan } from './crm-plan'
import { CrmResourceView } from './crm-resource-view'

type View = { id: string; label: string; resource?: CrmResource; extra?: 'funnel' | 'lowStock'; custom?: 'availability' | 'hours' }

const view = (resource: CrmResource, extra?: 'funnel' | 'lowStock'): View => ({
  id: resource.key,
  label: crm.resources[resource.key].title,
  resource,
  extra,
})

const VIEWS: Record<Exclude<CrmTab, 'plan'>, View[]> = {
  clientes: [view(customers), view(leads, 'funnel')],
  agenda: [view(appointments), view(services), view(staff), { id: 'hours', label: crm.hours.title, custom: 'hours' }],
  reservas: [view(bookings), { id: 'availability', label: crm.availability.title, custom: 'availability' }, view(properties)],
  ventas: [view(orders), view(products, 'lowStock')],
  cobros: [view(receivables)],
  logistica: [view(dispatches), view(vehicles), view(drivers)],
  redes: [view(socialPosts), view(wahaRules)],
}

/** Contenido de una pestaña de los módulos operativos. */
@Component({
  selector: 'bva-crm-panel',
  imports: [PanelState, CrmAvailability, CrmBusinessHours, CrmPlan, CrmResourceView],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (tab() === 'plan') {
      @defer (on immediate) { <bva-crm-plan [company]="company()" [modules]="modules()" /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> }
    } @else {
      <!-- Cambiar de pestaña recrea la sección y vuelve al primer apartado. -->
      @for (t of [tab()]; track t) {
        <div class="grid gap-4">
          @if (views().length > 1) {
            <div role="group" [attr.aria-label]="sections" class="flex gap-2 overflow-x-auto pb-1">
              @for (v of views(); track v.id) {
                <button
                  type="button"
                  [attr.aria-pressed]="v.id === current()?.id"
                  (click)="active.set(v.id)"
                  [class]="'min-h-10 shrink-0 cursor-pointer rounded-full border px-4 text-sm font-semibold ' + (v.id === current()?.id ? 'border-fg bg-fg text-canvas' : 'border-edge bg-surface text-dim hover:text-fg')"
                >{{ v.label }}</button>
              }
            </div>
          }
          @if (current(); as c) {
            @if (c.custom === 'availability') {
              @defer (on immediate) { <bva-crm-availability /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> }
            }
            @if (c.custom === 'hours') {
              @defer (on immediate) { <bva-crm-business-hours [role]="role()" /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> }
            }
            @if (c.resource) {
              <!-- La llave recrea la lista (y su estado, incluidas las alertas) al cambiar de apartado. -->
              @for (k of [c.id]; track k) {
                @defer (on immediate) { <bva-crm-resource-view [resource]="c.resource" [role]="role()" [extra]="c.extra ?? null" /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> }
              }
            }
          }
        </div>
      }
    }
  `,
})
export class CrmPanel {
  readonly tab = input.required<CrmTab>()
  readonly role = input.required<TenantRole>()
  readonly company = input.required<string>()
  readonly modules = input.required<readonly string[]>()
  protected readonly sections = crm.sections
  protected readonly active = signal<string | undefined>(undefined)
  protected readonly views = computed(() => {
    const t = this.tab()
    if (t === 'plan') return []
    return VIEWS[t].filter((v) => v.id !== 'wahaRules' || this.role() === 'owner' || this.role() === 'admin')
  })
  protected readonly current = computed(() => this.views().find((v) => v.id === this.active()) ?? this.views()[0])
}
