import { ChangeDetectionStrategy, Component, computed } from '@angular/core'
import { PanelIgnition } from '../components/auth/panel/panel-ignition'
import { AuthShell } from '../components/auth/auth-shell'
import { LoginForm } from '../components/auth/login-form'
import { useLoginForm } from '../hooks/useLoginForm'
import { usePageMeta } from '../hooks/usePageMeta'
import { useLocation } from '../hooks/useRouter'
import { loginPass } from '../utils/authPass'
import { login, pages, session } from '../content/es'

/** /ingresar: inicio de sesión de clientes y del equipo de BVA, con su panel que se enciende mientras escribe. */
@Component({
  selector: 'bva-login-page',
  imports: [AuthShell, PanelIgnition, LoginForm],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <bva-auth-shell id="login-title" [eyebrow]="text.eyebrow" [title]="text.title" [lead]="text.lead" tab="login">
      <div notice class="contents">
        @if (expired()) {
          <p role="status" class="rounded-md border border-[#f59e0b]/50 bg-[rgba(245,158,11,0.12)] px-4 py-3 text-[0.9rem] text-white">{{ expiredText }}</p>
        }
      </div>
      <div preview class="contents"><bva-panel-ignition [view]="view()" /></div>
      <bva-login-form [form]="form" />
    </bva-auth-shell>
  `,
})
export class LoginPage {
  protected readonly text = login
  protected readonly expiredText = session.expired
  protected readonly form = useLoginForm()
  /** Llegó aquí porque la sesión se cerró por inactividad (lo indica el panel al cerrarla). */
  private readonly location = useLocation()
  protected readonly expired = computed(() => this.location.state()['expired'] === true)
  protected readonly view = computed(() =>
    loginPass({ values: this.form.values(), audience: this.form.audience(), status: this.form.status() }),
  )
  constructor() {
    usePageMeta({ title: pages.login.title, description: pages.login.description })
  }
}
