import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { RouterLink } from '@angular/router'
import { BrowserWindow } from '../ui/browser-window'
import { PreviewSite } from '../clientSite/preview-site'
import { agentDemo } from '../../content/es'
import { PATHS } from '../../routing/paths'
import { demoAddress, type DemoSite } from '../../utils/agentDemo'
import type { SiteModel } from '../../utils/siteModel'

/** La página de ejemplo de la galería (navegable), para ver de dónde salen los datos que usa el agente. */
@Component({
  selector: 'bva-agent-demo-site',
  imports: [RouterLink, BrowserWindow, PreviewSite],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex min-w-0 flex-col gap-3' },
  template: `
    <div class="flex min-h-9 items-center justify-between gap-3">
      <p class="text-[0.75rem] font-bold tracking-[0.12em] text-muted uppercase">{{ text.sitePanel }}</p>
      <a [routerLink]="paths.gallery" [queryParams]="{ ver: site().galleryId }" class="text-[0.8rem] font-semibold text-blue-strong hover:underline">{{ text.seeSite }} →</a>
    </div>
    <bva-browser-window [url]="address()" [live]="true" [label]="site().name" [className]="'w-full flex-none ' + height()">
      <bva-preview-site [site]="page()" />
    </bva-browser-window>
    <p class="text-[0.75rem] text-muted">{{ text.pageHint }}</p>
  `,
})
export class AgentDemoSite {
  readonly site = input.required<DemoSite>()
  readonly page = input.required<SiteModel>()
  /** Alto del marco (clase de Tailwind): en la ventana de un agente se aprovecha más pantalla. */
  readonly height = input('h-130')
  protected readonly text = agentDemo
  protected readonly paths = PATHS
  protected readonly address = computed(() => demoAddress(this.site()))
}
