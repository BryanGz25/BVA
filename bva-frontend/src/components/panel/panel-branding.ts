import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core'
import { AdminCard } from '../admin/admin-card'
import { SubmitRow } from '../ui/submit-row'
import { TextInput } from '../ui/text-input'
import { DecorPicker } from '../decor/decor-picker'
import { useBranding } from '../../hooks/useBranding'
import { HEX_COLOR } from '../../utils/branding'
import type { TenantInfo } from '../../services/tenantPanelService'
import { panel } from '../../content/es'

/** Marca de la empresa (dueño y administrador): color principal, logo y decoración de temporada. */
@Component({
  selector: 'bva-panel-branding',
  imports: [AdminCard, SubmitRow, TextInput, DecorPicker],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <bva-admin-card [title]="text.title" [lead]="text.lead">
      <form novalidate class="grid gap-4 p-0.5" (submit)="$event.preventDefault(); form.submit()">
        <div class="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
          <bva-text-input id="brand-color" name="primaryColor" [label]="text.color" [maxlength]="7" [(value)]="form.color" />
          <input type="color" [attr.aria-label]="text.picker" [value]="preview()" (input)="form.color.set($any($event.target).value)" class="h-12 w-20 cursor-pointer rounded-md border border-edge bg-surface" />
        </div>
        <bva-text-input id="brand-logo" name="logoUrl" type="url" [label]="text.logo" [maxlength]="500" [(value)]="form.logoUrl" />
        <div class="flex items-center gap-3 rounded-md border-l-4 bg-subtle p-4" [style.border-color]="preview()">
          <span aria-hidden="true" class="size-10 shrink-0 rounded-md" [style.background-color]="preview()"></span>
          <span class="font-display text-lg font-semibold wrap-break-word">{{ tenant().name }}</span>
        </div>
        <div class="grid gap-2 border-t border-edge pt-4">
          <h3 class="m-0 text-base font-semibold">{{ text.decorTitle }}</h3>
          <p class="m-0 text-sm text-dim">{{ text.decorLead }}</p>
          <bva-decor-picker name="panel-decor" [value]="form.decor()" (changed)="form.decor.set($event)" />
        </div>
        <p class="text-sm text-dim">{{ text.note }}</p>
        <bva-submit-row [state]="form.state()" [label]="text.save" [sendingLabel]="text.saving" />
      </form>
    </bva-admin-card>
  `,
})
export class PanelBranding {
  readonly tenant = input.required<TenantInfo>()
  readonly saved = output<TenantInfo>()
  protected readonly text = panel.branding
  protected readonly form = useBranding(() => this.tenant(), (t) => this.saved.emit(t))
  protected readonly preview = computed(() => (HEX_COLOR.test(this.form.color()) ? this.form.color() : this.tenant().primaryColor))
}
