import { NgTemplateOutlet } from '@angular/common'
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { BrowserWindow } from '../ui/browser-window'
import { PreviewSite } from '../clientSite/preview-site'
import { FilterChips } from '../ui/filter-chips'
import { admin, adminLive, clientSite, modularPlan } from '../../content/es'
import { tenantSiteUrl } from '../../routing/paths'
import type { ApiTenant } from '../../services/adminTenantService'
import { fontFamily, previewTheme } from '../../utils/blankPreview'
import { SECTION_MODULE, hasChat, sectionsFor, siteFromPublic } from '../../utils/siteModel'
import { useSitePreviewControls, type PreviewDevice } from '../../hooks/useSitePreviewControls'

const BUTTON = 'inline-flex min-h-9 cursor-pointer items-center rounded-md border px-3 text-xs font-semibold transition-colors'
const moduleName = (key: string) => modularPlan.modules.find((m) => m.id === key)?.name ?? key

/**
 * La página real de una empresa dentro del super administrador, con los mismos componentes que su
 * página pública (/sitio/:slug): blanca si no tiene módulos, modular si tiene. Computadora o celular,
 * pantalla completa y la lista de secciones con el módulo que agrega cada una.
 */
@Component({
  selector: 'bva-live-site-preview',
  imports: [BrowserWindow, PreviewSite, FilterChips, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="grid gap-4">
      <p class="text-sm text-dim">{{ modular() ? siteText.modular : siteText.blank }}</p>
      @if (!live()) {
        <p class="rounded-md bg-subtle px-3 py-2 text-sm font-semibold">{{ siteText.off }}</p>
      }
      <ng-container *ngTemplateOutlet="toolbar" />
      <ng-container *ngTemplateOutlet="body; context: { cls: 'h-136' }" />
      <div class="flex flex-col gap-2">
        <p class="text-xs font-semibold tracking-wide text-dim uppercase">{{ text.sections }} · {{ modular() ? text.byModules : text.byPlan('Negocio') }}</p>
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
          <ng-container *ngTemplateOutlet="body; context: { cls: 'min-h-0 flex-1' }" />
        </div>
      }
    </div>

    <ng-template #toolbar>
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-3">
          <span [class]="'rounded-full px-2.5 py-1 text-xs font-semibold ' + (modular() ? 'bg-blue/10 text-blue-strong' : 'bg-subtle text-dim')">{{ modular() ? siteText.kindModular : siteText.kindBlank }}</span>
          <bva-filter-chips [options]="devices" [value]="c.device()" [label]="text.desktop" (changed)="c.setDevice($any($event))" />
        </div>
        <div class="flex flex-wrap gap-2">
          <a [href]="url()" target="_blank" rel="noopener noreferrer" [class]="button + ' border-line text-fg no-underline hover:border-fg'">{{ siteText.open }} ↗</a>
          <button type="button" (click)="c.full() ? c.closeFull() : c.openFull()" [class]="button + ' border-fg hover:bg-fg hover:text-surface'">{{ c.full() ? text.close : '⛶ ' + text.full }}</button>
        </div>
      </div>
    </ng-template>

    <ng-template #body let-cls="cls">
      <div [style.--pv-accent]="theme().accent" [style.--pv-on-accent]="theme().onAccent" [style.--pv-font]="font()" [class]="'flex flex-col ' + cls">
        <bva-browser-window [url]="tenant().slug + '.bva.cr'" [label]="text.label(tenant().name)" [live]="live()" [className]="'transition-[width] duration-520 ' + width()">
          @for (k of [key()]; track k) {
            <bva-preview-site [site]="site()" [logoUrl]="tenant().logoUrl" [coverUrl]="null" [zone]="null" stepLabel="" />
          }
        </bva-browser-window>
      </div>
    </ng-template>
  `,
})
export class LiveSitePreview {
  readonly tenant = input.required<ApiTenant>()
  readonly modules = input.required<readonly string[]>()
  protected readonly text = admin.preview
  protected readonly siteText = adminLive.detail.site
  protected readonly labels = clientSite.sectionLabels
  protected readonly button = BUTTON
  protected readonly moduleName = moduleName
  protected readonly c = useSitePreviewControls()
  protected readonly devices: { id: PreviewDevice; label: string }[] = [
    { id: 'computadora', label: admin.preview.desktop },
    { id: 'celular', label: admin.preview.mobile },
  ]
  protected readonly site = computed(() => siteFromPublic({ ...this.tenant(), modules: [...this.modules()], promotions: [] }))
  protected readonly modular = computed(() => this.site().kind === 'modular')
  protected readonly live = computed(() => this.tenant().status === 'active' || this.tenant().status === 'trial')
  protected readonly theme = computed(() => previewTheme(this.site().draft.color))
  protected readonly font = computed(() => fontFamily(this.site().draft.font))
  protected readonly width = computed(() => (this.c.device() === 'celular' ? 'w-[min(390px,100%)]' : 'w-full'))
  protected readonly url = computed(() => tenantSiteUrl(this.tenant().slug))
  protected readonly chat = computed(() => hasChat(this.site()))
  protected readonly key = computed(() => `${this.tenant().id}-${this.modules().join()}-${this.tenant().primaryColor}`)
  protected readonly chips = computed(() =>
    sectionsFor(this.site()).map((id) => ({ id, module: this.modular() ? SECTION_MODULE[id] : undefined })),
  )
}
