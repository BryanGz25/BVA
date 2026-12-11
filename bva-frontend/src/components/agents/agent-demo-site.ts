import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { RouterLink } from '@angular/router'
import { BrowserWindow } from '../ui/browser-window'
import { agentDemo } from '../../content/es'
import { PATHS } from '../../routing/paths'
import { demoAddress, type DemoSite } from '../../utils/agentDemo'

/** Página del negocio de ejemplo en miniatura (de la galería), para ver de dónde salen los datos del agente. */
@Component({
  selector: 'bva-agent-demo-site',
  imports: [RouterLink, BrowserWindow],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex min-w-0 flex-col gap-3' },
  template: `
    <p class="flex min-h-9 items-center text-[0.75rem] font-bold tracking-[0.12em] text-muted uppercase">{{ text.sitePanel }}</p>
    <bva-browser-window [url]="address()" [live]="true" [label]="site().name" className="h-105 w-full flex-none">
      <div class="relative flex min-h-36 flex-col justify-end gap-1 p-5 text-white" [style.background]="cover()">
        <p class="font-display text-[1.25rem] leading-tight font-bold">{{ site().name }}</p>
        <p class="max-w-[36ch] text-[0.85rem] leading-snug text-white/85">{{ site().headline }}</p>
      </div>
      <ul class="m-0 flex list-none flex-col gap-0 p-0 px-5 py-3">
        @for (it of site().items; track it.name) {
          <li class="flex items-baseline justify-between gap-3 border-b border-line py-2 text-[0.85rem] last:border-b-0">
            <span class="truncate">{{ it.name }}</span>
            <span class="shrink-0 font-semibold tabular-nums" [style.color]="site().color">{{ it.price }}</span>
          </li>
        }
      </ul>
      <div class="flex flex-col gap-1 border-t border-line bg-mist px-5 py-3 text-[0.75rem] text-muted">
        <span>{{ site().hours }}</span>
        <span>{{ site().address }}</span>
      </div>
    </bva-browser-window>
    <a [routerLink]="paths.gallery" [queryParams]="{ ver: site().galleryId }" class="self-start text-[0.85rem] font-semibold text-blue-strong hover:underline">{{ text.seeSite }} →</a>
  `,
})
export class AgentDemoSite {
  readonly site = input.required<DemoSite>()
  protected readonly text = agentDemo
  protected readonly paths = PATHS
  protected readonly address = computed(() => demoAddress(this.site()))
  protected readonly cover = computed(() => {
    const { cover, color } = this.site()
    const shade = `linear-gradient(180deg, rgba(10,10,11,0.05) 20%, rgba(10,10,11,0.72))`
    return cover ? `${shade}, url(${cover}) center / cover, ${color}` : `${shade}, ${color}`
  })
}
