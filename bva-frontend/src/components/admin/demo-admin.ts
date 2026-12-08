import { ChangeDetectionStrategy, Component } from '@angular/core'
import { PanelState } from '../panel/panel-state'
import { AdminSections } from './admin-sections'
import { AdminShell } from './admin-shell'
import { useAdminPanel } from '../../hooks/useAdminPanel'
import { admin, adminLive } from '../../content/es'

/** Demostración con datos de ejemplo: solo se usa cuando no hay servidor. Nada se guarda. */
@Component({
  selector: 'bva-demo-admin',
  imports: [PanelState, AdminSections, AdminShell],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (api.notice()) {
      <p role="status" class="mt-3 flex items-center justify-between gap-3 rounded-md bg-success px-4 py-2 text-sm font-semibold text-white">
        {{ api.notice() }}
        <button type="button" (click)="api.clearNotice()" [attr.aria-label]="close" class="cursor-pointer px-2">×</button>
      </p>
    }
    <bva-admin-shell [tabs]="tabs" [current]="api.tab()" (tab)="api.setTab($event)">
      @defer (on immediate) { <bva-admin-sections [api]="api" /> } @placeholder { <bva-panel-state [loading]="true" [error]="false" /> }
    </bva-admin-shell>
  `,
})
export class DemoAdmin {
  protected readonly api = useAdminPanel()
  protected readonly tabs = admin.tabs
  protected readonly close = adminLive.closeNotice
}
