import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import type { PanelTheme } from '../../hooks/useAdminTheme'

/** Fondo y ancho de los paneles con sesión, en modo claro u oscuro. */
@Component({
  selector: 'bva-panel-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'region',
    class: 'block min-h-dvh bg-canvas pt-header pb-20 text-fg transition-colors duration-300',
    '[attr.data-panel-theme]': 'theme()',
    '[attr.aria-busy]': 'busy() ? true : null',
    '[attr.aria-labelledby]': 'busy() ? null : (labelledBy() ?? null)',
    '[style]': 'accent() ?? null',
  },
  template: `<div class="page-container"><ng-content /></div>`,
})
export class PanelShell {
  readonly theme = input.required<PanelTheme>()
  readonly busy = input(false)
  /** Id del título del panel, para nombrar la región. */
  readonly labelledBy = input<string>()
  /** Variables --accent-* con el color de marca del cliente (el de BVA si se omite). */
  readonly accent = input<Record<string, string>>()
}
