import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { RouterLink } from '@angular/router'
import { Checkbox } from '../ui/checkbox'
import { PATHS } from '../../routing/paths'
import { account } from '../../content/es'
import type { RegisterFormValues } from '../../hooks/useRegisterForm'

type Key = 'terms' | 'privacy' | 'marketing'

/** Aceptación expresa de términos y privacidad (se abren en otra pestaña para no perder el formulario). */
@Component({
  selector: 'bva-legal-checks',
  imports: [RouterLink, Checkbox],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-3' },
  template: `
    <bva-checkbox id="reg-terms" name="terms" [label]="text.acceptTerms" [checked]="values().terms" (checkedChange)="changed.emit(['terms', $event])">
      <a [routerLink]="paths.terms" target="_blank" class="text-blue-strong underline underline-offset-4">{{ text.readTerms }}</a>
    </bva-checkbox>
    <bva-checkbox id="reg-privacy" name="privacy" [label]="text.acceptPrivacy" [checked]="values().privacy" (checkedChange)="changed.emit(['privacy', $event])">
      <a [routerLink]="paths.privacy" target="_blank" class="text-blue-strong underline underline-offset-4">{{ text.readPrivacy }}</a>
    </bva-checkbox>
    <bva-checkbox id="reg-marketing" name="marketing" [label]="text.marketing" [checked]="values().marketing" (checkedChange)="changed.emit(['marketing', $event])" />
  `,
})
export class LegalChecks {
  readonly values = input.required<Pick<RegisterFormValues, Key>>()
  readonly changed = output<[Key, boolean]>()
  protected readonly text = account.register
  protected readonly paths = PATHS
}
