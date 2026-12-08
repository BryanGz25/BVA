import { ChangeDetectionStrategy, Component, output } from '@angular/core'
import { RouterLink, RouterLinkActive } from '@angular/router'
import { MAIN_LINKS } from '../../config/navigation'
import { splitTo } from '../../utils/routerTarget'

const LINK =
  'inline-flex min-h-11 items-center text-[0.95rem] font-medium text-muted-on-dark no-underline transition-colors duration-160 ease-brand hover:text-white max-[860px]:w-full max-[860px]:text-[1.125rem] max-[860px]:text-white'

/** Enlaces de navegación principal. El enlace de la página actual va resaltado en blanco. */
@Component({
  selector: 'bva-nav-links',
  imports: [RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <ul class="m-0 flex list-none gap-6 p-0 max-[860px]:flex-col max-[860px]:gap-0">
      @for (item of links; track item.to) {
        <li>
          <a
            [routerLink]="item.target.path"
            [fragment]="item.target.fragment"
            [class]="link"
            routerLinkActive="text-white"
            [routerLinkActiveOptions]="{ exact: item.to === '/' }"
            (click)="navigated.emit()"
            >{{ item.label }}</a
          >
        </li>
      }
    </ul>
  `,
})
export class NavLinks {
  readonly navigated = output<void>()
  protected readonly link = LINK
  protected readonly links = MAIN_LINKS.map((item) => ({ ...item, target: splitTo(item.to) }))
}
