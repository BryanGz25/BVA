import { ChangeDetectionStrategy, Component, computed, input, output, viewChild } from '@angular/core'
import { BrowserWindow } from '../../ui/browser-window'
import { ModuleWidget } from './module-widget'
import { PanelSidebar } from './panel-sidebar'
import { usePreviewFocus } from '../../../hooks/usePreviewFocus'
import { modularPlan, pricing } from '../../../content/es'
import {
  MAX_DEMO_USES,
  PLAN_STEP_INDEX,
  demoRows,
  displayName,
  formatMetric,
  panelPalette,
  type PlanState,
} from '../../../utils/modularPlan'
import { slugify } from '../../../utils/blankPreview'
import { formatColones, type ModularQuote } from '../../../utils/pricing'

const { panel, guide } = modularPlan

/**
 * Panel de administración de ejemplo con la marca del cliente. Solo aparecen los módulos activos;
 * cada tarjeta se puede probar (agendar, cobrar, facturar…) y su cifra cambia al momento.
 * Con `canGoTo` se ofrece saltar a un paso del asistente. El contenido proyectado es el botón
 * para ampliar o reducir la vista en celular.
 */
@Component({
  selector: 'bva-panel-preview',
  imports: [BrowserWindow, ModuleWidget, PanelSidebar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex h-full min-h-0 flex-col' },
  template: `
    <bva-browser-window [url]="address()" [label]="text.label" [live]="modules().length > 0" className="w-full">
      <div [style]="palette()" class="@container flex min-h-full bg-(--panel-bg) text-(--panel-text) transition-colors duration-520 select-text">
        <bva-panel-sidebar [name]="name()" [logoUrl]="logoUrl()" [modules]="modules()" />
        <div class="flex min-w-0 flex-1 flex-col gap-4 p-4 @2xl:p-6">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <p class="m-0 font-display text-[1.25rem] font-bold">{{ text.home }}</p>
            @if (canGoTo()) {
              @for (k of [quote().perMonth]; track k) {
                <button
                  type="button"
                  (click)="goTo.emit(steps.plan)"
                  [title]="guide.seePlan"
                  class="animate-[fade-in_300ms_ease-out_both] cursor-pointer rounded-full bg-(--panel-card) px-3 py-1 text-[0.75rem] font-semibold text-(--panel-muted) shadow-sm hover:text-(--panel-text)"
                >{{ summary() }} →</button>
              }
            } @else {
              <span class="rounded-full bg-(--panel-card) px-3 py-1 text-[0.75rem] font-semibold text-(--panel-muted) shadow-sm">{{ summary() }}</span>
            }
          </div>
          <p class="m-0 text-[0.8rem] text-(--panel-muted)">{{ text.tryHint }}</p>
          <div class="grid grid-cols-1 gap-3 @lg:grid-cols-2 @4xl:grid-cols-3">
            <bva-module-widget
              id="base"
              [name]="text.base"
              [metricLabel]="text.baseMetric.label"
              [metricValue]="baseMetric()"
              [rows]="baseRows()"
              [actionLabel]="text.baseAction.label"
              [maxed]="baseUses() >= max"
              (try)="tried.emit($event)"
            />
            @for (m of modules(); track m.id) {
              <bva-module-widget
                [id]="m.id"
                [name]="m.name"
                [metricLabel]="m.metric.label"
                [metricValue]="metric(m)"
                [rows]="rows(m)"
                [actionLabel]="m.action.label"
                [maxed]="usesOf(m.id) >= max"
                [fresh]="m.id === state().lastActivated"
                (try)="tried.emit($event)"
              />
            }
            @if (canGoTo() && modules().length < all) {
              <button
                type="button"
                (click)="goTo.emit(steps.modulos)"
                class="flex min-h-40 cursor-pointer flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed border-(--panel-line) p-4 text-center text-(--panel-muted) transition-colors duration-160 hover:border-(--pv-accent) hover:text-(--panel-text)"
              >
                <span aria-hidden="true" class="grid size-9 place-items-center rounded-full bg-(--pv-accent) text-[1.2rem] font-bold text-(--pv-on-accent)">+</span>
                <span class="font-semibold">{{ guide.addModules }}</span>
                <span class="text-[0.75rem]">{{ guide.addModulesHint }}</span>
              </button>
            }
          </div>
          @if (modules().length === 0) {
            <p class="rounded-md border border-dashed border-(--panel-line) p-6 text-center text-[0.9rem] text-(--panel-muted)">{{ text.empty }}</p>
          }
        </div>
      </div>
      <div actions class="contents"><ng-content /></div>
    </bva-browser-window>
  `,
})
export class PanelPreview {
  readonly state = input.required<PlanState>()
  readonly quote = input.required<ModularQuote>()
  readonly logoUrl = input<string | null>(null)
  readonly uses = input.required<Record<string, number>>()
  /** Saltar a un paso del asistente (agregar módulos o ver el plan). */
  readonly canGoTo = input(false)
  readonly tried = output<string>()
  readonly goTo = output<number>()

  private readonly win = viewChild.required(BrowserWindow)
  protected readonly text = panel
  protected readonly guide = guide
  protected readonly steps = PLAN_STEP_INDEX
  protected readonly max = MAX_DEMO_USES
  protected readonly all = modularPlan.modules.length
  protected readonly modules = computed(() => modularPlan.modules.filter((m) => this.state().active.includes(m.id)))
  protected readonly name = computed(() => displayName(this.state()))
  protected readonly address = computed(() => panel.url(slugify(this.name())))
  protected readonly palette = computed(() => panelPalette(this.state().panelStyle))
  protected readonly baseUses = computed(() => this.uses()['base'] ?? 0)
  protected readonly baseMetric = computed(() => formatMetric(panel.baseMetric, this.baseUses(), panel.baseAction.delta))
  protected readonly baseRows = computed(() => demoRows(panel.baseAction, panel.baseSample, this.baseUses()))
  protected readonly summary = computed(() => `${guide.modulesCount(this.modules().length)} · ${formatColones(this.quote().perMonth)} ${pricing.perMonth}`)

  constructor() {
    usePreviewFocus(() => this.win().scrollElement(), () => this.state().lastActivated, { resetWithoutZone: false })
  }
  protected usesOf(id: string) {
    return this.uses()[id] ?? 0
  }
  protected metric(m: (typeof modularPlan.modules)[number]) {
    return formatMetric(m.metric, this.usesOf(m.id), m.action.delta)
  }
  protected rows(m: (typeof modularPlan.modules)[number]) {
    return demoRows(m.action, m.sample, this.usesOf(m.id))
  }
}
