import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { RouterLink } from '@angular/router'
import { PATHS } from '../../routing/paths'
import { SITE } from '../../config/site'
import { Logo } from './logo'

/** Logo + nombre, enlazados al inicio. `tone="light"` sobre fondos oscuros. */
@Component({
  selector: 'bva-brand-link',
  imports: [RouterLink, Logo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <a [routerLink]="home" class="inline-flex min-h-11 items-center gap-2 no-underline" (click)="clicked.emit()">
      <bva-logo [size]="size()" [tone]="tone()" />
      <span class="font-display text-xl font-extrabold tracking-[-0.04em]">{{ showFullName() ? site.name : site.shortName }}</span>
      @if (!showFullName()) {
        <span class="sr-only">Business Solutions, ir al inicio</span>
      }
    </a>
  `,
})
export class BrandLink {
  readonly size = input(30)
  readonly tone = input<'light' | 'dark'>('light')
  readonly showFullName = input(false)
  readonly clicked = output<void>()
  protected readonly home = PATHS.home
  protected readonly site = SITE
}
