import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core'
import { BTN_MAIN, InputField, SelectField } from './live-ui'
import type { AdminRole } from '../../services/authService'
import type { NewTeamMember } from '../../services/adminTeamService'
import { adminLive } from '../../content/es'

const { team: text } = adminLive
const EMPTY: NewTeamMember = { fullName: '', email: '', adminRole: 'support', password: '' }

/** Alta de una persona del equipo con contraseña temporal. El servidor valida correo y largo. */
@Component({
  selector: 'bva-team-new-member',
  imports: [InputField, SelectField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <form novalidate (submit)="$event.preventDefault(); submit()" class="mt-6 grid gap-3 border-t border-edge pt-5">
      <h3 class="m-0 text-sm font-semibold">{{ text.add }}</h3>
      <div class="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <bva-input-field [label]="text.name" [value]="values().fullName" (changed)="set('fullName', $event)" />
        <bva-input-field [label]="text.email" type="email" [value]="values().email" (changed)="set('email', $event)" />
        <bva-select-field [label]="text.head[1]" [value]="values().adminRole" (changed)="set('adminRole', $event)">
          @for (role of roles; track role) {
            <option [value]="role">{{ text.roles[role] }}</option>
          }
        </bva-select-field>
        <bva-input-field [label]="text.password" type="password" [value]="values().password" (changed)="set('password', $event)" />
      </div>
      <p class="m-0 text-xs text-dim">{{ text.roleHelp[values().adminRole] }} {{ text.passwordHelp }}</p>
      <button type="submit" [disabled]="busy()" [class]="main + ' w-fit'">{{ text.create }}</button>
    </form>
  `,
})
export class TeamNewMember {
  readonly busy = input(false)
  /** Crea la persona; devuelve true si se guardó (entonces se limpia el formulario). */
  readonly create = input.required<(member: NewTeamMember) => Promise<boolean>>()
  protected readonly text = text
  protected readonly roles = Object.keys(text.roles) as AdminRole[]
  protected readonly main = BTN_MAIN
  protected readonly values = signal(EMPTY)
  protected set(key: keyof NewTeamMember, value: string) {
    this.values.update((current) => ({ ...current, [key]: value }))
  }
  protected async submit() {
    const v = this.values()
    if (await this.create()({ ...v, fullName: v.fullName.trim(), email: v.email.trim() })) this.values.set(EMPTY)
  }
}
