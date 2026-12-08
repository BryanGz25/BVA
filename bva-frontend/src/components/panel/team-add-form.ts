import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { AdminCard } from '../admin/admin-card'
import { SubmitRow } from '../ui/submit-row'
import { TextInput } from '../ui/text-input'
import { TeamAreaSelect } from './team-area-select'
import type { usePanelTeam } from '../../hooks/usePanelData'
import { panel } from '../../content/es'
import type { TenantRole } from '../../services/tenantPanelService'

/** Alta de una persona nueva con su rol y área. */
@Component({
  selector: 'bva-team-add-form',
  imports: [AdminCard, SubmitRow, TextInput, TeamAreaSelect],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <bva-admin-card [title]="text.addTitle">
      <form novalidate (submit)="$event.preventDefault(); team().submit()" class="grid gap-4 sm:grid-cols-2">
        <bva-text-input id="team-name" name="fullName" [label]="text.fullName" autocomplete="off" [value]="team().form().fullName" (valueChange)="team().change('fullName', $event)" />
        <bva-text-input id="team-email" name="email" type="email" [label]="text.email" autocomplete="off" [value]="team().form().email" (valueChange)="team().change('email', $event)" />
        <bva-text-input id="team-password" name="password" type="password" [label]="text.password" autocomplete="new-password" [value]="team().form().password" (valueChange)="team().change('password', $event)" />
        <bva-team-area-select id="team-area" [value]="team().form().area" (changed)="team().change('area', $event || 'general')" />
        <fieldset class="m-0 flex flex-col gap-2 border-0 p-0 sm:col-span-2">
          <legend class="mb-1 text-sm font-semibold">{{ text.role }}</legend>
          @for (r of roles(); track r) {
            <label class="flex cursor-pointer items-start gap-2 text-sm">
              <input type="radio" name="role" [value]="r" [checked]="team().form().role === r" (change)="team().change('role', r)" class="mt-1" />
              <span><span class="font-semibold">{{ roleNames[r] }}</span> · <span class="text-dim">{{ text.roleHelp[r] }}</span></span>
            </label>
          }
        </fieldset>
        <bva-submit-row [state]="team().state()" [label]="text.submit" [sendingLabel]="text.sending" className="sm:col-span-2" />
      </form>
    </bva-admin-card>
  `,
})
export class TeamAddForm {
  readonly team = input.required<ReturnType<typeof usePanelTeam>>()
  readonly roles = input.required<TenantRole[]>()
  protected readonly text = panel.team
  protected readonly roleNames = panel.roles
}
