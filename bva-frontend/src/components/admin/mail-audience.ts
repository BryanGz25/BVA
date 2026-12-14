import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { ToggleChips } from './toggle-chips'
import type { AdminMailApi } from '../../hooks/useAdminMail'
import type { Audience, MailPurpose } from '../../services/adminInsightsService'
import { adminLive } from '../../content/es'

const { mail: text, tenantStatus, industries, billing } = adminLive
const entries = (labels: Record<string, string>) => Object.keys(labels).map((id) => ({ id, label: labels[id]! }))
type ListKey = 'tenantStatuses' | 'industries' | 'plans' | 'roles'

/** Filtros de a quién va el correo, con el conteo en vivo y una muestra de destinatarios. */
@Component({
  selector: 'bva-mail-audience',
  imports: [ToggleChips],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid content-start gap-5 rounded-xl border border-edge bg-subtle/40 p-5', role: 'region', '[attr.aria-label]': 'text.audience' },
  template: `
    @let m = mail();
    @let a = m.audience();
    <h3 class="font-display text-base font-semibold">{{ text.audience }}</h3>
    @if (a.tenantIds.length > 0) {
      <p class="m-0 flex flex-wrap items-center gap-2 rounded-md border border-blue/40 bg-blue/5 p-3 text-sm">
        {{ text.chosen(a.tenantIds.length) }}
        <button type="button" (click)="m.clearTenants()" class="cursor-pointer font-semibold underline underline-offset-4">{{ text.clearChosen }}</button>
      </p>
    }
    <bva-toggle-chips [label]="text.purpose" [options]="purposes" [selected]="[m.purpose()]" (toggled)="m.setPurpose(asPurpose($event))" />
    <bva-toggle-chips [label]="text.statuses" [options]="statuses" [selected]="a.tenantStatuses" (toggled)="change('tenantStatuses', $event)" />
    <bva-toggle-chips [label]="text.industries" [options]="industries" [selected]="a.industries" (toggled)="change('industries', $event)" [allLabel]="text.all" />
    <bva-toggle-chips [label]="text.plans" [options]="plans" [selected]="a.plans" (toggled)="change('plans', $event)" [allLabel]="text.all" />
    <bva-toggle-chips [label]="text.roles" [options]="roles" [selected]="a.roles" (toggled)="change('roles', $event)" />
    <div aria-live="polite" class="grid gap-2 rounded-lg border border-edge bg-surface p-4 text-sm">
      @let p = m.preview();
      @if (m.counting() || !p) {
        <p class="text-dim">{{ text.previewLoading }}</p>
      } @else if (p.recipients === 0) {
        <p class="font-semibold text-error">{{ text.previewNone }}</p>
      } @else {
        <p class="font-display text-lg font-semibold">{{ text.preview(p.recipients, p.tenants) }}</p>
        @if (p.recipients > p.max) {
          <p class="font-semibold text-error">{{ text.previewMax(p.max) }}</p>
        }
        <p class="text-xs font-semibold text-dim uppercase">{{ text.sample }}</p>
        <ul class="m-0 grid list-none gap-1 p-0 text-xs">
          @for (r of p.sample; track r.email) {
            <li class="flex flex-wrap justify-between gap-x-3">
              <span class="truncate">{{ r.name }} · {{ r.tenant }}</span>
              <span class="wrap-anywhere text-dim">{{ r.email }}</span>
            </li>
          }
        </ul>
      }
    </div>
  `,
})
export class MailAudience {
  readonly mail = input.required<AdminMailApi>()
  protected readonly text = text
  protected readonly purposes = entries(text.purposes)
  protected readonly statuses = entries(tenantStatus)
  protected readonly industries = entries(industries)
  protected readonly plans = entries(billing.plans)
  protected readonly roles = entries(text.roleLabels)
  protected asPurpose(id: string) {
    return id as MailPurpose
  }
  protected change(key: ListKey, id: string) {
    this.mail().changeAudience(key, id as Audience[ListKey][number])
  }
}
