import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { Button } from '../ui/button'
import { TextInput } from '../ui/text-input'
import { StatusMessage } from '../ui/status-message'

/**
 * Paso con un código: título, texto, un campo y el botón. Lo usan el segundo factor del equipo de BVA y
 * el código que llega por correo en «Continuar con Google». Ranuras: `[above]` (antes del campo) y el
 * contenido sin marcar (acciones secundarias debajo).
 */
@Component({
  selector: 'bva-code-step',
  imports: [Button, TextInput, StatusMessage],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents', '[attr.id]': 'null' },
  template: `
    <form class="flex flex-col gap-5" (submit)="submitted.emit($event)" novalidate>
      <div class="flex flex-col gap-1.5">
        <h2 class="text-[1.25rem]">{{ title() }}</h2>
        @if (lead()) {
          <p class="text-[0.925rem] text-muted">{{ lead() }}</p>
        }
      </div>
      <ng-content select="[above]" />
      <bva-text-input
        [id]="id()"
        name="code"
        [label]="label()"
        [value]="value()"
        (valueChange)="edited.emit($event)"
        [inputmode]="recovery() ? 'text' : 'numeric'"
        [maxlength]="recovery() ? 9 : 6"
        [placeholder]="recovery() ? 'ABCD-2345' : '123456'"
        [autocapitalize]="recovery() ? 'characters' : 'off'"
        [spellcheck]="false"
        autocomplete="one-time-code"
        [required]="true"
      />
      <bva-button type="submit" [disabled]="sending()" className="w-full">{{ sending() ? sendingLabel() : submitLabel() + ' →' }}</bva-button>
      <div>
        <bva-status-message [tone]="tone()">{{ message() }}</bva-status-message>
      </div>
      <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <ng-content />
      </div>
    </form>
  `,
})
export class CodeStep {
  readonly id = input.required<string>()
  readonly title = input.required<string>()
  readonly lead = input('')
  readonly label = input.required<string>()
  readonly value = input.required<string>()
  /** true = código de recuperación (letras y números con guion); false = 6 dígitos. */
  readonly recovery = input(false)
  readonly sending = input(false)
  readonly submitLabel = input.required<string>()
  readonly sendingLabel = input.required<string>()
  readonly message = input('')
  readonly tone = input<'neutral' | 'ok' | 'error'>('neutral')
  readonly edited = output<string>()
  readonly submitted = output<Event>()
}
