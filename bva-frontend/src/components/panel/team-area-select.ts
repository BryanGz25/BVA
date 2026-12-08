import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { SelectInput } from '../ui/select-input'
import { account } from '../../content/es'
import { USER_AREAS, type UserArea } from '../../services/tenantPanelService'

const text = account.team

/** Área del colaborador, con la explicación de para qué sirve. */
@Component({
  selector: 'bva-team-area-select',
  imports: [SelectInput],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-2' },
  template: `
    <bva-select-input [id]="id()" [label]="text.area" [value]="value()" [options]="options" (valueChange)="changed.emit($any($event))" />
    <p class="text-[0.85rem] text-dim">{{ text.areaHelp }}</p>
  `,
})
export class TeamAreaSelect {
  readonly id = input.required<string>()
  readonly value = input.required<UserArea | ''>()
  readonly changed = output<UserArea | ''>()
  protected readonly text = text
  protected readonly options: { value: UserArea | ''; label: string }[] = [
    { value: '', label: text.noArea },
    ...USER_AREAS.map((value) => ({ value, label: text.areas[value] })),
  ]
}
