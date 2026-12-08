import { ChangeDetectionStrategy, Component, computed } from '@angular/core'
import { AdminCard } from '../admin/admin-card'
import { PanelState } from './panel-state'
import { useMyConsents } from '../../hooks/useProfile'
import { account } from '../../content/es'

const DATE = new Intl.DateTimeFormat('es-CR', { day: 'numeric', month: 'short', year: 'numeric' })

/** Consentimientos propios: documento, versión, fecha y si se aceptó. */
@Component({
  selector: 'bva-profile-consents',
  imports: [AdminCard, PanelState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <bva-admin-card [title]="text.consentsTitle" [lead]="text.consentsLead">
      <bva-panel-state [loading]="c.loading()" [error]="c.error()" [empty]="list().length === 0" [emptyText]="text.noConsents" (retry)="c.reload()" />
      @if (!c.loading() && !c.error() && list().length > 0) {
        <ul class="m-0 grid list-none gap-2 p-0">
          @for (item of list(); track item.id) {
            <li class="flex flex-wrap items-center justify-between gap-2 rounded-md border border-edge p-3 text-sm">
              <span class="font-semibold">{{ text.documents[item.document] }}</span>
              <span class="text-dim">{{ text.version(item.version) }} · {{ date(item.createdAt) }}</span>
              <span class="rounded-full bg-subtle px-2.5 py-0.5 text-xs font-semibold">{{ item.accepted ? text.accepted : text.rejected }}</span>
            </li>
          }
        </ul>
      }
    </bva-admin-card>
  `,
})
export class ProfileConsents {
  protected readonly text = account.profile
  protected readonly c = useMyConsents()
  protected readonly list = computed(() => this.c.data() ?? [])
  protected readonly date = (v: string) => DATE.format(new Date(v))
}
