import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { AdminCard } from './admin-card'
import { LiveCompanyData } from './live-company-data'
import { LiveCompanyLegal } from './live-company-legal'
import { BTN_LINE } from './live-ui'
import type { useAdminTenant } from '../../hooks/useAdminTenants'
import type { ApiTenant } from '../../services/adminTenantService'
import { adminAgentValue, adminLive } from '../../content/es'

/** Datos de la empresa y módulos encendidos. */
@Component({
  selector: 'bva-live-company-general',
  imports: [AdminCard, LiveCompanyData, LiveCompanyLegal],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="grid gap-6">
      <bva-admin-card [title]="text.edit">
        <bva-live-company-data [tenant]="tenant()" [busy]="api().busy()" (saved)="api().saveData($event)" />
        <label class="mt-4 flex items-start gap-3 text-sm">
          <input type="checkbox" [checked]="tenant().isTest === true" [disabled]="api().busy()" (change)="api().saveData({ isTest: tenant().isTest !== true })" class="mt-0.5 size-4 accent-blue" />
          <span><span class="font-semibold">{{ value.markTest }}</span> <span class="block text-dim">{{ value.markTestHint }}</span></span>
        </label>
      </bva-admin-card>
      <bva-admin-card [title]="text.legal.title" [lead]="text.legal.lead">
        <bva-live-company-legal [tenant]="tenant()" [busy]="api().busy()" (saved)="api().saveData($event)" />
      </bva-admin-card>
      <bva-admin-card [title]="text.modules" [lead]="text.modulesLead">
        <ul class="m-0 grid list-none gap-2 p-0 sm:grid-cols-2">
          @for (m of api().catalog.data()?.modules ?? []; track m.key) {
            @let on = modules().includes(m.key);
            <li>
              <label [class]="line + ' flex w-full items-center gap-3 py-2 text-left text-sm'">
                <input type="checkbox" [checked]="on" [disabled]="api().busy()" (change)="api().toggleModule(m.key, !on)" class="size-4 accent-blue" />
                {{ m.label }}
              </label>
            </li>
          }
        </ul>
      </bva-admin-card>
    </div>
  `,
})
export class LiveCompanyGeneral {
  readonly tenant = input.required<ApiTenant>()
  readonly modules = input.required<string[]>()
  readonly api = input.required<ReturnType<typeof useAdminTenant>>()
  protected readonly text = adminLive.detail
  protected readonly line = BTN_LINE
  protected readonly value = adminAgentValue
}
