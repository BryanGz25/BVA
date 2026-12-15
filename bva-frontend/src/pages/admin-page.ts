import { ChangeDetectionStrategy, Component, computed } from '@angular/core'
import { AdminForbidden } from '../components/admin/admin-forbidden'
import { DemoAdmin } from '../components/admin/demo-admin'
import { IdleWarning } from '../components/admin/idle-warning'
import { LiveAdmin } from '../components/admin/live-admin'
import { AdminSearch } from '../components/admin/admin-search'
import { PanelShell } from '../components/admin/panel-shell'
import { PanelTopBar } from '../components/admin/panel-top-bar'
import { PageLoader } from '../components/ui/page-loader'
import { admin, adminLive } from '../content/es'
import { useAdminSession } from '../hooks/useAdminSession'
import { useAdminTheme } from '../hooks/useAdminTheme'
import { usePageMeta } from '../hooks/usePageMeta'

/**
 * /admin: panel del super administrador. Pide sesión al servidor; sin sesión lleva a /ingresar y con
 * sesión de empresa explica que no tiene permiso. Con sesión trabaja sobre la API real; solo si el
 * servidor no responde muestra la demostración con datos de ejemplo y lo avisa.
 * Barra y menú fijos, modo claro u oscuro recordado; sin actividad avisa y cierra a los 5 minutos.
 */
@Component({
  selector: 'bva-admin-page',
  imports: [AdminForbidden, AdminSearch, DemoAdmin, IdleWarning, LiveAdmin, PanelShell, PanelTopBar, PageLoader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @switch (session.status()) {
      @case ('checking') {
        <bva-panel-shell [theme]="theme.theme()" [busy]="true">
          <p class="pt-8 text-sm text-dim">{{ text.sessionCheck }}</p>
          <bva-page-loader [page]="true" />
        </bva-panel-shell>
      }
      @case ('forbidden') {
        <bva-admin-forbidden />
      }
      @default {
        <bva-panel-shell [theme]="theme.theme()" labelledBy="admin-title">
          @if (session.idle.phase().phase === 'warning') {
            @defer (on immediate) {
              <bva-idle-warning [secondsLeft]="secondsLeft()" (stayConnected)="session.idle.stayConnected()" (leave)="session.logout()" />
            }
          }
          <bva-panel-top-bar
            [title]="text.title"
            titleId="admin-title"
            [subtitle]="session.profile() ? text.signedIn(session.profile()!.fullName) : text.session"
            [isDark]="theme.isDark()"
            [showLogout]="live()"
            [logoutLabel]="text.logout"
            (themeToggled)="theme.toggle()"
            (logout)="session.logout()"
          >
            @if (live()) {
              <bva-admin-search center />
            }
          </bva-panel-top-bar>
          <p class="mt-5 inline-flex items-start gap-2 rounded-2xl border border-edge bg-surface px-3 py-1 text-xs text-dim">
            <span aria-hidden="true" [class]="'mt-1.25 size-1.5 shrink-0 rounded-full ' + (live() ? 'bg-emerald-500' : 'bg-amber-500')"></span>
            {{ live() ? liveText.liveNotice : text.offlineNotice }}
          </p>
          @if (live()) {
            @defer (on immediate) { <bva-live-admin (logout)="session.logout()" /> } @placeholder { <bva-page-loader /> }
          } @else {
            @defer (on immediate) { <bva-demo-admin /> } @placeholder { <bva-page-loader /> }
          }
        </bva-panel-shell>
      }
    }
  `,
})
export class AdminPage {
  protected readonly text = admin
  protected readonly liveText = adminLive
  protected readonly session = useAdminSession()
  protected readonly theme = useAdminTheme()
  protected readonly live = computed(() => this.session.status() === 'ok')
  protected readonly secondsLeft = computed(() => {
    const phase = this.session.idle.phase()
    return phase.phase === 'warning' ? phase.secondsLeft : 0
  })
  constructor() {
    usePageMeta({ title: admin.title, description: admin.description, noindex: true })
  }
}
