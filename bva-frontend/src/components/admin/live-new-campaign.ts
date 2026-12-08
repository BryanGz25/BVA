import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { BTN_MAIN, InputField, SelectField } from './live-ui'
import type { useAdminCampaigns } from '../../hooks/useAdminCrm'
import { adminLive } from '../../content/es'

/** Formulario de una promoción nueva (nace como borrador). */
@Component({
  selector: 'bva-live-new-campaign',
  imports: [InputField, SelectField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <form novalidate (submit)="submit($event)" class="grid items-end gap-3 sm:grid-cols-3">
      <bva-select-field [label]="text.kind" [value]="c().form().kind" (changed)="c().change('kind', $event)">
        @for (o of kinds; track o[0]) { <option [value]="o[0]">{{ o[1] }}</option> }
      </bva-select-field>
      <bva-input-field [label]="text.fields.title" [value]="c().form().title" (changed)="c().change('title', $event)" />
      <bva-input-field [label]="text.fields.discount" type="number" [value]="c().form().discount" (changed)="c().change('discount', $event)" />
      <bva-input-field [label]="text.fields.starts" type="date" [value]="c().form().starts" (changed)="c().change('starts', $event)" />
      <bva-input-field [label]="text.fields.ends" type="date" [value]="c().form().ends" (changed)="c().change('ends', $event)" />
      <bva-select-field [label]="text.fields.tenant" [value]="c().form().tenantId" (changed)="c().change('tenantId', $event)">
        <option value="">{{ text.everyone }}</option>
        @for (t of c().tenants(); track t.id) { <option [value]="'' + t.id">{{ t.name }}</option> }
      </bva-select-field>
      <button type="submit" [disabled]="c().busy()" [class]="main + ' min-h-10 sm:col-start-3'">{{ text.create }}</button>
    </form>
  `,
})
export class LiveNewCampaign {
  readonly c = input.required<ReturnType<typeof useAdminCampaigns>>()
  protected readonly text = adminLive.campaigns
  protected readonly kinds = Object.entries(adminLive.campaigns.kinds)
  protected readonly main = BTN_MAIN

  protected submit(event: Event) {
    event.preventDefault()
    void this.c().create()
  }
}
