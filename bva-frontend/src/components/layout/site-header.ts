import { ChangeDetectionStrategy, Component, computed } from '@angular/core'
import { BrandLink } from '../brand/brand-link'
import { Button } from '../ui/button'
import { NavLinks } from './nav-links'
import { MenuToggle } from './menu-toggle'
import { PATHS } from '../../routing/paths'
import { useSiteHeader } from '../../hooks/useSiteHeader'
import { useSessionHint } from '../../hooks/useSessionHint'
import { layout } from '../../content/es'

/**
 * Encabezado fijo. Transparente sobre la portada (fondo oscuro) y sólido al desplazarse,
 * al abrir el menú o en cualquier otra página. Con la sesión abierta ofrece volver al panel.
 */
@Component({
  selector: 'bva-site-header',
  imports: [BrandLink, Button, NavLinks, MenuToggle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <header
      [class]="
        'fixed inset-x-0 top-0 z-50 h-header border-b border-transparent text-white transition-[background-color,border-color] duration-240 ease-brand ' +
        (header.solid() ? 'border-line-dark bg-[rgba(10,10,11,0.92)] backdrop-blur-[10px]' : '')
      "
    >
      <div class="page-container flex h-full items-center justify-between gap-6">
        <bva-brand-link (clicked)="header.close()" />
        <bva-menu-toggle [open]="header.open()" (toggled)="header.toggle()" />
        <nav
          id="menu-principal"
          [attr.aria-label]="text.mainNav"
          [class]="
            'flex items-center gap-8 max-[860px]:absolute max-[860px]:top-header max-[860px]:left-0 max-[860px]:right-0 max-[860px]:flex-col max-[860px]:items-stretch max-[860px]:gap-4 max-[860px]:border-b max-[860px]:border-line-dark max-[860px]:bg-ink max-[860px]:px-gutter max-[860px]:pt-6 max-[860px]:pb-8 max-[860px]:animate-[fade-in_200ms_ease-out_both] ' +
            (header.open() ? 'max-[860px]:flex' : 'max-[860px]:hidden')
          "
        >
          <bva-nav-links (navigated)="header.close()" />
          <bva-button [to]="panelTarget()" (click)="header.close()" variant="secondary" [onDark]="true" className="min-h-11">
            {{ session() ? text.goPanel : text.login }}
          </bva-button>
          <bva-button [to]="contact" (click)="header.close()" className="min-h-11">{{ text.contact }}</bva-button>
        </nav>
      </div>
    </header>
  `,
})
export class SiteHeader {
  protected readonly header = useSiteHeader()
  protected readonly session = useSessionHint()
  protected readonly text = layout
  protected readonly contact = PATHS.contact
  protected readonly panelTarget = computed(() => {
    const kind = this.session()
    return kind ? (kind === 'admin' ? PATHS.admin : PATHS.panel) : PATHS.login
  })
}
