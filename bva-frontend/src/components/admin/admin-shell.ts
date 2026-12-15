import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { AdminSidebar, type SidebarTab } from './admin-sidebar'
import { adminLive } from '../../content/es'

/**
 * Menú lateral fijo del panel y el contenido de la sección activa (demostración y datos reales).
 * Cada cambio de sección entra con una transición suave.
 */
@Component({
  selector: 'bva-admin-shell',
  imports: [AdminSidebar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'mt-6 grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[13rem_minmax(0,1fr)]' },
  template: `
    <bva-admin-sidebar [tabs]="tabs()" [active]="current()" [label]="nav" (selected)="tab.emit($event)" [logoutLabel]="logoutLabel()" (logout)="logout.emit()" />
    @for (key of [current()]; track key) {
      <div class="min-w-0 animate-panel-in"><ng-content /></div>
    }
  `,
})
export class AdminShell {
  readonly tabs = input.required<readonly SidebarTab[]>()
  readonly current = input.required<string>()
  readonly tab = output<string>()
  readonly logoutLabel = input('')
  readonly logout = output<void>()
  protected readonly nav = adminLive.nav
}
