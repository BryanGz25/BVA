import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { Button } from '../ui/button'
import { Checkbox } from '../ui/checkbox'
import { login } from '../../content/es'
import type { SecondFactorApi } from '../../hooks/useSecondFactor'

/** Códigos de recuperación del equipo de BVA: se ven una sola vez, y solo se entra al panel al confirmar que se guardaron. */
@Component({
  selector: 'bva-recovery-codes',
  imports: [Button, Checkbox],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <div class="flex flex-col gap-5">
      <div class="flex flex-col gap-1.5">
        <h2 class="text-[1.25rem]">{{ text.title }}</h2>
        <p class="text-[0.925rem] text-muted">{{ text.lead }}</p>
      </div>
      <ul [attr.aria-label]="text.list" class="m-0 grid list-none grid-cols-2 gap-x-4 gap-y-2 rounded-md bg-mist p-4 font-mono text-[1rem] font-semibold">
        @for (code of second().recoveryCodes(); track code) {
          <li class="select-all">{{ code }}</li>
        }
      </ul>
      <div class="flex flex-wrap gap-3">
        <bva-button variant="secondary" (click)="second().copy('codes')">{{ second().copied() === 'codes' ? text.copied : text.copy }}</bva-button>
        <bva-button variant="secondary" (click)="second().download()">{{ text.download }}</bva-button>
      </div>
      <bva-checkbox id="login-codes-saved" name="saved" [label]="text.saved" [checked]="second().saved()" (checkedChange)="second().saved.set($event)" />
      <bva-button [disabled]="!second().saved()" className="w-full" (click)="second().finish()">{{ text.continue }} →</bva-button>
    </div>
  `,
})
export class RecoveryCodes {
  readonly second = input.required<SecondFactorApi>()
  protected readonly text = login.twoStep.recovery
}
