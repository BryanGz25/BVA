import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { PanelState } from '../panel/panel-state'
import { count } from '../../utils/adminMetrics'
import { useCatalogAlerts } from '../../hooks/useAdminOps'
import type { AdminMetrics } from '../../services/adminInsightsService'
import { adminLive } from '../../content/es'

const text = adminLive.metrics.ai
const PANEL = 'rounded-xl border border-edge bg-surface p-5 shadow-sm transition-colors duration-300'

/**
 * Fiabilidad por agente (ok, aprobación, verificación fallida, error) y empresas que trabajan sin
 * catálogo. Solo muestra: los datos vienen de las métricas y de su propio endpoint.
 */
@Component({
  selector: 'bva-ai-reliability',
  imports: [PanelState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-4' },
  template: `
    @if (rows().length) {
      <section [class]="panel" [attr.aria-label]="text.byAgent">
        <h3 class="mb-3 font-display text-base font-semibold">{{ text.byAgent }}</h3>
        <div class="overflow-x-auto">
          <table class="w-full min-w-140 text-left text-sm text-fg">
            <thead class="bg-subtle text-dim">
              <tr>
                @for (label of heads; track label) {
                  <th scope="col" class="p-2">{{ label }}</th>
                }
              </tr>
            </thead>
            <tbody>
              @for (row of rows(); track row.code) {
                <tr class="border-b border-edge">
                  <th scope="row" class="p-2 font-medium">{{ row.name ?? row.code }}</th>
                  <td class="p-2">{{ row.total }}</td>
                  <td class="p-2 text-chart-good">{{ row.ok }}</td>
                  <td class="p-2">{{ row.approval }}</td>
                  <td class="p-2 text-warning">{{ row.verification }}</td>
                  <td class="p-2 text-chart-bad">{{ row.error }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>
    }
    <section [class]="panel" [attr.aria-label]="text.catalogTitle">
      <h3 class="mb-1 font-display text-base font-semibold">{{ text.catalogTitle }}</h3>
      <p class="mb-3 text-sm text-dim">{{ text.catalogLead }}</p>
      <bva-panel-state [loading]="alerts.loading()" [error]="!!alerts.error()" [empty]="!alerts.loading() && !alerts.error() && !alerts.data()?.length" [emptyText]="text.catalogNone" (retry)="alerts.reload()" />
      @if (alerts.data()?.length) {
        <ul class="m-0 grid list-none gap-2 p-0">
          @for (t of alerts.data()!; track t.tenantId) {
            <li class="flex flex-wrap items-center gap-2 rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-sm">
              <span class="font-semibold">{{ t.name }}</span>
              <span class="text-dim">{{ t.slug }}</span>
              @if (t.whatsapp) {
                <span class="rounded-full bg-subtle px-2 py-0.5 text-xs">{{ text.whatsapp }}</span>
              }
              @for (code of t.agents; track code) {
                <span class="rounded-full bg-subtle px-2 py-0.5 text-xs">{{ code }}</span>
              }
            </li>
          }
        </ul>
      }
    </section>
  `,
})
export class AiReliability {
  readonly ai = input.required<AdminMetrics['ai']>()
  protected readonly text = text
  protected readonly panel = PANEL
  protected readonly heads = [text.agent, text.total, text.okRate, text.approval, text.verification, text.errors]
  protected readonly alerts = useCatalogAlerts()
  protected readonly rows = computed(() => (this.ai().reliabilityByAgent ?? []).map((r) => ({ ...r, total: count(r.total) })))
}
