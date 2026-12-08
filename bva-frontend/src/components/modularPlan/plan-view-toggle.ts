import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import type { PlanView } from '../../hooks/useWizardUi'
import { modularPlan } from '../../content/es'

const { view: text } = modularPlan

/** Cambia la vista del plan entre el panel de administración y la página que verán sus clientes. */
@Component({
  selector: 'bva-plan-view-toggle',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'radiogroup', '[attr.aria-label]': 'text.label', class: 'inline-flex self-center rounded-full border border-line bg-white p-1 shadow-sm' },
  template: `
    @for (o of options; track o.id) {
      <button
        type="button"
        role="radio"
        [attr.aria-checked]="view() === o.id"
        (click)="changed.emit(o.id)"
        [class]="'min-h-9 cursor-pointer rounded-full px-4 text-[0.85rem] font-semibold transition-colors duration-160 ' + (view() === o.id ? 'bg-ink text-white' : 'text-muted hover:text-ink')"
      >{{ o.label }}</button>
    }
  `,
})
export class PlanViewToggle {
  readonly view = input.required<PlanView>()
  readonly changed = output<PlanView>()
  protected readonly text = text
  protected readonly options: { id: PlanView; label: string }[] = [
    { id: 'panel', label: text.panel },
    { id: 'pagina', label: text.site },
  ]
}
