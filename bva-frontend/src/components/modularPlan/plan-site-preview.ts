import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { BrowserWindow } from '../ui/browser-window'
import { PreviewSite } from '../clientSite/preview-site'
import type { PlanState } from '../../utils/modularPlan'
import { slugify } from '../../utils/blankPreview'
import { siteFromPlan } from '../../utils/siteModel'
import { modularPlan } from '../../content/es'

/**
 * La página pública del plan que se está armando: su marca y una sección por cada módulo activo
 * (citas, reservas, tienda, promociones, contacto y chat). Se puede usar como la usarían sus clientes.
 * El contenido proyectado es el botón para ampliar o reducir la vista en celular.
 */
@Component({
  selector: 'bva-plan-site-preview',
  imports: [BrowserWindow, PreviewSite],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <bva-browser-window [url]="address()" [live]="state().active.length > 0" [label]="text.siteLabel(name())" className="w-full">
      <bva-preview-site [site]="site()" [logoUrl]="logoUrl()" />
      <div actions class="contents"><ng-content /></div>
    </bva-browser-window>
  `,
})
export class PlanSitePreview {
  readonly state = input.required<PlanState>()
  readonly logoUrl = input<string | null>(null)
  protected readonly text = modularPlan.view
  protected readonly site = computed(() => siteFromPlan(this.state()))
  protected readonly name = computed(() => this.site().draft.name)
  protected readonly address = computed(() => `${slugify(this.name())}.com`)
}
