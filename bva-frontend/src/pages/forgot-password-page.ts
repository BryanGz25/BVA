import { ChangeDetectionStrategy, Component } from '@angular/core'
import { AuthShell } from '../components/auth/auth-shell'
import { ForgotForm } from '../components/auth/forgot-form'
import { usePageMeta } from '../hooks/usePageMeta'
import { account } from '../content/es'

/** /recuperar: pedir el enlace para restablecer la contraseña. */
@Component({
  selector: 'bva-forgot-password-page',
  imports: [AuthShell, ForgotForm],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <bva-auth-shell id="forgot-title" [eyebrow]="text.eyebrow" [title]="text.title" [lead]="text.lead">
      <bva-forgot-form />
    </bva-auth-shell>
  `,
})
export class ForgotPasswordPage {
  protected readonly text = account.forgot
  constructor() {
    usePageMeta({ title: account.forgot.meta.title, description: account.forgot.meta.description, noindex: true })
  }
}
