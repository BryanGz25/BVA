import { ChangeDetectionStrategy, Component } from '@angular/core'
import { AdminCard, AdminTable, Badge } from './admin-card'
import { DEMO_AGENT_LICENSES } from '../../config/adminDemo'
import { AGENT_OFFERS, EXTRA_RUNS_PRICE } from '../../config/agents'
import { licenseRows, licensesIncome } from '../../utils/agentLicenses'
import { formatColones } from '../../utils/pricing'
import { admin, agents as catalog } from '../../content/es'

const NUMBER = new Intl.NumberFormat('es-CR')

/**
 * Agentes de IA en el panel: licencias de cada empresa con su uso del mes (alerta al 80 % del
 * cupo para ofrecer ejecuciones extra), ingreso mensual y el catálogo con los mismos precios
 * que ve el público en /servicios/agentes.
 */
@Component({
  selector: 'bva-admin-agents',
  imports: [AdminCard, AdminTable, Badge],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="grid gap-6">
      <bva-admin-card [title]="text.title" [lead]="text.lead">
        <dl class="mb-5 grid grid-cols-3 gap-3 max-sm:grid-cols-1">
          @for (s of summary; track s[0]) {
            <div class="rounded-md bg-mist p-4">
              <dt class="text-xs font-semibold tracking-wide text-muted uppercase">{{ s[0] }}</dt>
              <dd class="m-0 font-display text-2xl font-bold">{{ s[1] }}</dd>
            </div>
          }
        </dl>
        <div class="overflow-x-auto">
          <bva-admin-table [head]="licenseHead" [rows]="rows">
            <ng-template let-r>
              <td>{{ r.tenant }}</td>
              <td>{{ nameOf(r.agent) }}</td>
              <td>{{ colones(r.monthly) }}</td>
              <td>
                <div class="flex flex-col gap-1 md:min-w-40">
                  <span class="text-xs">{{ number(r.used) }} / {{ number(r.runs) }}</span>
                  <span aria-hidden="true" class="h-1.5 overflow-hidden rounded-full bg-line">
                    <span [class]="'block h-full rounded-full ' + (r.nearLimit ? 'bg-[#f59e0b]' : 'bg-blue')" [style.width.%]="Math.min(r.usage, 1) * 100"></span>
                  </span>
                  @if (r.nearLimit) {
                    <span class="text-xs font-semibold text-[#b45309]">{{ text.offerExtra(colones(extraPrice)) }}</span>
                  }
                </div>
              </td>
              <td><bva-badge [label]="r.status" /></td>
            </ng-template>
          </bva-admin-table>
        </div>
      </bva-admin-card>

      <bva-admin-card [title]="text.catalogTitle" [lead]="text.catalogLead">
        <div class="overflow-x-auto">
          <bva-admin-table [head]="catalogHead" [rows]="offers">
            <ng-template let-a>
              <td>{{ nameOf(a.id) }}</td><td>{{ colones(a.monthly) }}</td><td>{{ number(a.runs) }}</td>
            </ng-template>
          </bva-admin-table>
        </div>
      </bva-admin-card>
    </div>
  `,
})
export class AdminAgents {
  protected readonly text = admin.agents
  protected readonly Math = Math
  protected readonly rows = licenseRows(DEMO_AGENT_LICENSES)
  protected readonly offers = AGENT_OFFERS
  protected readonly extraPrice = EXTRA_RUNS_PRICE
  protected readonly colones = formatColones
  protected readonly licenseHead = [admin.agents.cols.tenant, admin.agents.cols.agent, admin.agents.cols.license, admin.agents.cols.usage, admin.agents.cols.status]
  protected readonly catalogHead = [admin.agents.cols.agent, admin.agents.cols.license, admin.agents.cols.included]
  protected readonly summary = [
    [admin.agents.active, String(this.rows.filter((r) => r.status === 'Activo').length)],
    [admin.agents.income, formatColones(licensesIncome(this.rows))],
    [admin.agents.near, String(this.rows.filter((r) => r.nearLimit).length)],
  ]
  protected nameOf(id: string) {
    return catalog.items[id as keyof typeof catalog.items]?.name ?? id
  }
  protected number(n: number) {
    return NUMBER.format(n)
  }
}
