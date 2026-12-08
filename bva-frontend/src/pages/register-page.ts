import { ChangeDetectionStrategy, Component, computed } from '@angular/core'
import { PanelIgnition } from '../components/auth/panel/panel-ignition'
import { AuthShell } from '../components/auth/auth-shell'
import { RegisterForm } from '../components/auth/register-form'
import { usePageMeta } from '../hooks/usePageMeta'
import { useRegisterForm } from '../hooks/useRegisterForm'
import { registerPass } from '../utils/authPass'
import { account } from '../content/es'

/** /registro: alta de una empresa con su dueño, en dos pasos y con la tarjeta de acceso en vivo. */
@Component({
  selector: 'bva-register-page',
  imports: [AuthShell, PanelIgnition, RegisterForm],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <bva-auth-shell id="register-title" [eyebrow]="text.eyebrow" [title]="text.title" [lead]="text.lead" tab="register">
      <div preview class="contents"><bva-panel-ignition [view]="view()" /></div>
      <bva-register-form [form]="form" />
    </bva-auth-shell>
  `,
})
export class RegisterPage {
  protected readonly text = account.register
  protected readonly form = useRegisterForm()
  protected readonly view = computed(() =>
    registerPass({ values: this.form.values(), status: this.form.state().status, created: Boolean(this.form.created()) }),
  )
  constructor() {
    usePageMeta({ title: account.register.meta.title, description: account.register.meta.description })
  }
}
