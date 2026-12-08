import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { RouterLink } from '@angular/router'
import { AdminCard } from '../admin/admin-card'
import { Button } from '../ui/button'
import { Checkbox } from '../ui/checkbox'
import { TextInput } from '../ui/text-input'
import { StatusMessage } from '../ui/status-message'
import { downloadFile, usePanelPrivacy } from '../../hooks/usePanelData'
import { LEGAL_LINKS } from '../../config/navigation'
import { myDataFile } from '../../utils/tenantPanel'
import { panel } from '../../content/es'
import type { TenantSession } from '../../hooks/useTenantSession'

const DATE = new Intl.DateTimeFormat('es-CR', { day: 'numeric', month: 'short', year: 'numeric' })

/**
 * Derechos de la persona (Ley 8968): descargar sus datos, documentos legales y pedir la baja de su
 * cuenta confirmando con su contraseña. BVA la revisa y anonimiza la cuenta.
 */
@Component({
  selector: 'bva-panel-privacy',
  imports: [RouterLink, AdminCard, Button, Checkbox, TextInput, StatusMessage],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-6' },
  template: `
    <bva-admin-card [title]="text.title" [lead]="text.lead">
      <div class="grid gap-4 sm:grid-cols-2">
        <div class="flex flex-col gap-2 rounded-md bg-subtle p-4">
          <p class="font-semibold">{{ text.mine }}</p>
          <p class="text-sm text-dim">{{ text.downloadHelp }}</p>
          <bva-button variant="secondary" className="self-start" (click)="download()">{{ text.download }}</bva-button>
          <p class="text-xs text-dim">{{ text.correct }}</p>
        </div>
        <div class="flex flex-col gap-2 rounded-md bg-subtle p-4">
          <p class="font-semibold">{{ text.docs }}</p>
          <ul class="m-0 flex list-none flex-col gap-1 p-0 text-sm">
            @for (l of links; track l.to) {
              <li><a [routerLink]="l.to" class="text-blue-strong underline-offset-4 hover:underline dark:text-blue-soft">{{ l.label }}</a></li>
            }
          </ul>
        </div>
      </div>
    </bva-admin-card>

    <bva-admin-card [title]="text.deleteTitle" [lead]="text.deleteLead">
      @if (session().user()?.role === 'owner') {
        <p class="mb-4 rounded-md bg-[rgba(245,158,11,0.12)] p-3 text-sm">{{ text.ownerNote }}</p>
      }
      <form novalidate (submit)="$event.preventDefault(); p.submit()" class="grid gap-4">
        <bva-text-input id="del-password" name="password" type="password" [label]="text.password" autocomplete="current-password" [(value)]="p.password" />
        <bva-text-input id="del-reason" name="reason" [label]="text.reason" [maxlength]="500" [(value)]="p.reason" />
        <bva-checkbox id="del-confirm" name="confirm" [label]="text.confirm" [(checked)]="p.confirmed" />
        <div class="flex flex-wrap items-center gap-3">
          <bva-button type="submit" variant="secondary" [disabled]="p.state().status === 'sending'" className="border-error text-error hover:bg-error hover:text-white">
            {{ p.state().status === 'sending' ? text.sending : text.submit }}
          </bva-button>
          <bva-status-message [tone]="tone()">{{ p.state().message }}</bva-status-message>
        </div>
      </form>
      @if (history().length > 0) {
        <div class="mt-6 flex flex-col gap-2">
          <p class="text-sm font-semibold">{{ text.history }}</p>
          <ul class="m-0 grid list-none gap-2 p-0">
            @for (h of history(); track h.id) {
              <li class="flex flex-wrap items-center justify-between gap-2 rounded-md border border-edge p-3 text-sm">
                <span>{{ date(h.createdAt) }}{{ h.reason ? ' · ' + h.reason : '' }}</span>
                <span class="rounded-full bg-subtle px-2.5 py-0.5 text-xs font-semibold">{{ text.statuses[h.status] }}</span>
              </li>
            }
          </ul>
        </div>
      }
    </bva-admin-card>
  `,
})
export class PanelPrivacy {
  readonly session = input.required<TenantSession>()
  protected readonly text = panel.privacy
  protected readonly links = LEGAL_LINKS
  protected readonly p = usePanelPrivacy()
  protected readonly history = computed(() => this.p.history.data() ?? [])
  protected readonly date = (v: string) => DATE.format(new Date(v))
  protected readonly tone = computed(() => {
    const s = this.p.state().status
    return s === 'ok' ? 'ok' : s === 'error' ? 'error' : 'neutral'
  })
  protected download() {
    const tenant = this.session().tenant()
    const file = myDataFile({
      user: this.session().user(),
      company: tenant ? { name: tenant.name, slug: tenant.slug } : null,
      deletionRequests: this.history(),
    })
    downloadFile(file.name, file.content)
  }
}
