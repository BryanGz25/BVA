import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { BTN_LINE, formatDay } from './live-ui'
import { initials } from '../../utils/blankPreview'
import type { PlatformCompany } from '../../services/adminTenantService'
import { adminLive } from '../../content/es'

/** BVA arriba de la lista: una sola empresa con sus socios (los dueños), aparte de los clientes. */
@Component({
  selector: 'bva-our-company-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    @let c = company();
    @if (c === null) {
      <p class="mb-5 rounded-lg border border-dashed border-edge bg-subtle p-4 text-sm text-dim">{{ text.missing }}</p>
    } @else if (c) {
      <section [attr.aria-label]="text.eyebrow"
        class="mb-6 grid gap-4 rounded-xl border border-blue/25 bg-[linear-gradient(135deg,rgb(47_91_255/0.08),transparent_60%)] p-5 md:grid-cols-[minmax(0,1fr)_auto]">
        <div class="flex min-w-0 items-center gap-4">
          <span aria-hidden="true" class="grid size-12 shrink-0 place-items-center rounded-lg bg-ink font-display text-lg font-bold text-white">{{ initials(c.name) }}</span>
          <div class="min-w-0">
            <p class="text-xs font-bold tracking-[0.16em] text-blue-strong uppercase dark:text-blue-soft">{{ text.eyebrow }}</p>
            <p class="font-display text-lg font-semibold">{{ c.name }}</p>
            <p class="text-xs text-dim">{{ status[c.status] }} · {{ text.partners(c.partners.length) }} · {{ text.lead }}</p>
          </div>
        </div>
        <div class="flex items-center md:justify-end">
          <button type="button" (click)="opened.emit()" [class]="line">{{ text.open }}</button>
        </div>
        @if (c.partners.length === 0) {
          <p class="text-sm text-dim md:col-span-2">{{ text.noPartners }}</p>
        } @else {
          <ul class="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 md:col-span-2 lg:grid-cols-3">
            @for (p of c.partners; track p.id) {
              <li class="flex min-w-0 items-center gap-3 rounded-lg border border-edge bg-surface p-3">
                <span aria-hidden="true" class="grid size-10 shrink-0 place-items-center rounded-full bg-blue/12 text-sm font-semibold text-blue-strong dark:text-blue-soft">{{ initials(p.fullName) }}</span>
                <span class="flex min-w-0 flex-col">
                  <span class="truncate text-sm font-semibold">{{ p.fullName }}</span>
                  <span class="text-xs wrap-anywhere text-dim">{{ p.email }}</span>
                  <span class="text-xs text-dim">{{ p.lastLoginAt ? text.lastLogin(day(p.lastLoginAt)) : text.neverLogged }}</span>
                </span>
              </li>
            }
          </ul>
        }
      </section>
    }
  `,
})
export class OurCompanyCard {
  readonly company = input<PlatformCompany | null | undefined>()
  readonly opened = output<void>()
  protected readonly text = adminLive.companies.ours
  protected readonly status: Record<string, string> = adminLive.tenantStatus
  protected readonly line = BTN_LINE
  protected readonly initials = initials
  protected readonly day = formatDay
}
