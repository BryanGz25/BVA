import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { PreviewLogo } from '../../ui/preview-logo'
import { modularPlan, type PlanModule } from '../../../content/es'

/** Menú lateral del panel: logo y nombre del negocio, Inicio y solo los módulos activos. */
@Component({
  selector: 'bva-panel-sidebar',
  imports: [PreviewLogo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'hidden w-52 shrink-0 flex-col gap-1 bg-(--panel-side) p-4 text-[0.85rem] text-(--panel-side-muted) @2xl:flex' },
  template: `
    <div class="mb-3 flex min-w-0 items-center gap-2.5">
      <bva-preview-logo [name]="name()" [url]="logoUrl()" shape="square" [size]="32" />
      <p class="m-0 truncate font-display text-[0.95rem] font-bold text-(--panel-side-text)">{{ name() }}</p>
    </div>
    <span class="rounded-sm bg-(--pv-accent) px-3 py-2 font-semibold text-(--pv-on-accent)">{{ home }}</span>
    @for (m of modules(); track m.id) {
      <span class="animate-[fade-in_300ms_ease-out_both] truncate rounded-sm px-3 py-2">{{ m.name }}</span>
    }
  `,
})
export class PanelSidebar {
  readonly name = input.required<string>()
  readonly logoUrl = input<string | null>(null)
  readonly modules = input.required<readonly PlanModule[]>()
  protected readonly home = modularPlan.panel.home
}
