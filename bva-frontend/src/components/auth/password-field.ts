import { ChangeDetectionStrategy, Component, input, model } from '@angular/core'
import { LucideEye, LucideEyeOff } from '@lucide/angular'
import { Field } from '../ui/field'
import { FIELD_INPUT_CLASS } from '../ui/formClasses'
import { usePasswordField } from '../../hooks/usePasswordField'
import { login } from '../../content/es'

/** Contraseña con botón para mostrarla y aviso de mayúsculas activadas. */
@Component({
  selector: 'bva-password-field',
  imports: [Field, LucideEye, LucideEyeOff],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block', '[attr.id]': 'null' },
  template: `
    <bva-field [id]="id()" [label]="label()">
      <div class="relative">
        <input
          [id]="id()"
          name="password"
          [type]="field.visible() ? 'text' : 'password'"
          [attr.autocomplete]="autocomplete()"
          [value]="value()"
          (input)="value.set($any($event.target).value)"
          (keydown)="field.onKey($event)"
          (keyup)="field.onKey($event)"
          (blur)="field.onBlur()"
          required
          [attr.aria-describedby]="field.capsLock() ? id() + '-caps' : null"
          [class]="inputClass"
        />
        <button
          type="button"
          (click)="field.toggle()"
          [attr.aria-pressed]="field.visible()"
          [attr.aria-label]="field.visible() ? text.hidePassword : text.showPassword"
          class="absolute inset-y-1 right-1 grid w-11 cursor-pointer place-items-center rounded-sm text-muted transition-colors hover:bg-mist hover:text-ink"
        >
          @if (field.visible()) {
            <svg lucideEyeOff aria-hidden="true" class="size-5"></svg>
          } @else {
            <svg lucideEye aria-hidden="true" class="size-5"></svg>
          }
        </button>
      </div>
      @if (field.capsLock()) {
        <p [id]="id() + '-caps'" class="text-[0.8rem] font-semibold text-[#b45309] animate-[fade-in_200ms_ease-out_both]">⇪ {{ text.capsLock }}</p>
      }
    </bva-field>
  `,
})
export class PasswordField {
  readonly id = input.required<string>()
  readonly label = input.required<string>()
  readonly autocomplete = input.required<'current-password' | 'new-password'>()
  readonly value = model('')
  protected readonly field = usePasswordField()
  protected readonly text = login.form
  protected readonly inputClass = `${FIELD_INPUT_CLASS} pr-14 [&::-ms-reveal]:hidden`
}
