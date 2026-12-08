import { ChangeDetectionStrategy, Component, computed } from '@angular/core'
import { AuthShell } from '../components/auth/auth-shell'
import { ResetForm } from '../components/auth/reset-form'
import { usePageMeta } from '../hooks/usePageMeta'
import { useSearchParams } from '../hooks/useRouter'
import { account } from '../content/es'

/** /restablecer?token=…: elegir la contraseña nueva. */
@Component({
  selector: 'bva-reset-password-page',
  imports: [AuthShell, ResetForm],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <bva-auth-shell id="reset-title" [eyebrow]="text.eyebrow" [title]="text.title" [lead]="text.lead">
      <bva-reset-form [token]="token()" />
    </bva-auth-shell>
  `,
})
export class ResetPasswordPage {
  protected readonly text = account.reset
  private readonly search = useSearchParams()
  protected readonly token = computed(() => this.search.params().get('token') ?? '')
  constructor() {
    usePageMeta({ title: account.reset.meta.title, description: account.reset.meta.description, noindex: true })
  }
}
