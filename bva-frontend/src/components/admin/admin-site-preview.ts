import { NgTemplateOutlet } from '@angular/common'
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { AdminSiteBody } from './admin-site-body'
import { FilterChips } from '../ui/filter-chips'
import { admin, clientSite, modularPlan, pricing } from '../../content/es'
import type { DemoTenant } from '../../config/adminDemo'
import { siteFromTenant } from '../../utils/adminBilling'
import { SECTION_MODULE, hasChat, sectionsFor } from '../../utils/siteModel'
import { useSitePreviewControls, type PreviewDevice, type PreviewView } from '../../hooks/useSitePreviewControls'

const BUTTON = 'min-h-9 cursor-pointer rounded-md border px-3 text-xs font-semibold transition-colors'
const moduleName = (key: string) => modularPlan.modules.find((m) => m.id === key)?.name ?? key

/**
 * Vista de la página de una empresa en el panel: la página pública (y, en modulares, también su
 * panel), en computadora o celular, con la lista de secciones que tiene y por qué las tiene.
 * Se puede abrir en pantalla completa.
 */
@Component({
  selector: 'bva-admin-site-preview',
  imports: [AdminSiteBody, FilterChips, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="grid gap-4">
      <ng-container *ngTemplateOutlet="toolbar" />
      <bva-admin-site-body [tenant]="tenant()" [view]="c.view()" [device]="c.device()" className="h-136" />
      <div class="flex flex-col gap-2">
        <p class="text-xs font-semibold tracking-wide text-dim uppercase">{{ text.sections }} · {{ tenant().kind === 'blanca' ? text.byPlan(planName()) : text.byModules }}</p>
        <ul class="m-0 flex list-none flex-wrap gap-1.5 p-0">
          @for (s of chips(); track s.id) {
            <li [class]="'rounded-full px-2.5 py-1 text-xs ' + (s.module ? 'bg-blue/10 font-semibold text-blue-strong' : 'bg-subtle text-dim')">
              {{ labels[s.id] }}@if (s.module) { · {{ text.fromModule }} {{ moduleName(s.module) }} }
            </li>
          }
          @if (chat()) {
            <li class="rounded-full bg-blue/10 px-2.5 py-1 text-xs font-semibold text-blue-strong">{{ text.chat }} · {{ text.fromModule }} {{ moduleName('ai_agents') }}</li>
          }
        </ul>
      </div>
      @if (c.full()) {
        <div role="dialog" aria-modal="true" [attr.aria-label]="text.label(tenant().name)" class="fixed inset-0 z-90 flex flex-col gap-4 bg-[rgba(10,10,11,0.92)] p-4 backdrop-blur-sm animate-[fade-in_200ms_ease-out_both] sm:p-6">
          <div class="rounded-lg bg-surface p-3 text-fg"><ng-container *ngTemplateOutlet="toolbar" /></div>
          <bva-admin-site-body [tenant]="tenant()" [view]="c.view()" [device]="c.device()" className="min-h-0 flex-1" />
        </div>
      }
    </div>
    <ng-template #toolbar>
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap gap-3">
          @if (views().length > 1) {
            <bva-filter-chips [options]="views()" [value]="c.view()" [label]="text.page" (changed)="c.setView($any($event))" />
          }
          <bva-filter-chips [options]="devices" [value]="c.device()" [label]="text.desktop" (changed)="c.setDevice($any($event))" />
        </div>
        <button type="button" (click)="c.full() ? c.closeFull() : c.openFull()" [class]="button + ' border-fg hover:bg-fg hover:text-surface'">{{ c.full() ? text.close : '⛶ ' + text.full }}</button>
      </div>
    </ng-template>
  `,
})
export class AdminSitePreview {
  readonly tenant = input.required<DemoTenant>()
  protected readonly text = admin.preview
  protected readonly labels = clientSite.sectionLabels
  protected readonly button = BUTTON
  protected readonly moduleName = moduleName
  protected readonly c = useSitePreviewControls()
  protected readonly devices: { id: PreviewDevice; label: string }[] = [
    { id: 'computadora', label: admin.preview.desktop },
    { id: 'celular', label: admin.preview.mobile },
  ]
  protected readonly views = computed<{ id: PreviewView; label: string }[]>(() => [
    { id: 'pagina', label: this.text.page },
    ...(this.tenant().kind === 'modular' ? [{ id: 'panel' as const, label: this.text.panel }] : []),
  ])
  private readonly site = computed(() => siteFromTenant(this.tenant()))
  protected readonly chat = computed(() => hasChat(this.site()))
  protected readonly planName = computed(() => pricing.blankPlans.find((p) => p.id === this.tenant().plan)?.name ?? this.tenant().plan)
  protected readonly chips = computed(() =>
    sectionsFor(this.site()).map((id) => ({ id, module: this.tenant().kind === 'modular' ? SECTION_MODULE[id] : undefined })),
  )
}
