import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { BrowserWindow } from '../ui/browser-window'
import { PreviewSite } from '../clientSite/preview-site'
import { PanelPreview } from '../modularPlan/panel/panel-preview'
import { admin } from '../../content/es'
import type { DemoTenant } from '../../config/adminDemo'
import { siteFromTenant, tenantPlanState } from '../../utils/adminBilling'
import { modularQuote } from '../../utils/pricing'
import { fontFamily, previewTheme, siteAddress } from '../../utils/blankPreview'
import { useModuleDemo } from '../../hooks/useModuleDemo'
import type { PreviewDevice, PreviewView } from '../../hooks/useSitePreviewControls'

/**
 * La página de la empresa tal como la ven sus clientes (o, en modulares, su panel), con los mismos
 * componentes del sitio y su propio diseño. En "celular" se muestra en el ancho de un teléfono.
 */
@Component({
  selector: 'bva-admin-site-body',
  imports: [BrowserWindow, PreviewSite, PanelPreview],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (view() === 'panel' && tenant().kind === 'modular') {
      <div [style.--pv-accent]="theme().accent" [style.--pv-on-accent]="theme().onAccent" [style.--pv-font]="font()" [class]="'mx-auto flex transition-[width] duration-520 ' + width() + ' ' + className()">
        <bva-panel-preview [state]="state()" [quote]="quote()" [logoUrl]="null" [uses]="demo.uses()" (tried)="demo.tryModule($event)" />
      </div>
    } @else {
      <div [style.--pv-accent]="theme().accent" [style.--pv-on-accent]="theme().onAccent" [style.--pv-font]="font()" [class]="'flex flex-col ' + className()">
        <bva-browser-window [url]="address()" [label]="label()" [live]="tenant().status !== 'Suspendida'" [className]="'transition-[width] duration-520 ' + width()">
          @for (k of [key()]; track k) {
            <bva-preview-site [site]="site()" [logoUrl]="null" [coverUrl]="null" [zone]="null" stepLabel="" />
          }
        </bva-browser-window>
      </div>
    }
  `,
})
export class AdminSiteBody {
  readonly tenant = input.required<DemoTenant>()
  readonly view = input.required<PreviewView>()
  readonly device = input.required<PreviewDevice>()
  readonly className = input('')
  protected readonly demo = useModuleDemo()
  protected readonly site = computed(() => siteFromTenant(this.tenant()))
  protected readonly theme = computed(() => previewTheme(this.tenant().site.color))
  protected readonly font = computed(() => fontFamily(this.site().draft.font))
  protected readonly width = computed(() => (this.device() === 'celular' ? 'w-[min(390px,100%)]' : 'w-full'))
  protected readonly state = computed(() => tenantPlanState(this.tenant()))
  protected readonly quote = computed(() => modularQuote(this.state().active, this.tenant().billing))
  protected readonly label = computed(() => admin.preview.label(this.tenant().name))
  protected readonly address = computed(() => siteAddress(this.site().draft.name, this.tenant().kind === 'blanca' ? this.site().draft.plan : 'negocio'))
  protected readonly key = computed(() => `${this.tenant().id}-${this.tenant().modules.join()}-${this.site().draft.plan}`)
}
