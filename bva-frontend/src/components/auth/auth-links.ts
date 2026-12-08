import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { RouterLink } from '@angular/router'

/** Enlaces secundarios bajo un formulario de cuenta. */
@Component({
  selector: 'bva-auth-links',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <ul class="m-0 flex list-none flex-wrap justify-between gap-3 p-0 text-[0.9rem]">
      @for (link of links(); track link.to) {
        <li>
          <a [routerLink]="link.to" class="inline-block py-1 font-semibold text-blue-strong underline-offset-4 hover:underline">{{ link.label }}</a>
        </li>
      }
    </ul>
  `,
})
export class AuthLinks {
  readonly links = input.required<readonly { to: string; label: string }[]>()
}
