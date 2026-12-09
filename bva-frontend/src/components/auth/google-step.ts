import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { Button } from '../ui/button'
import { StatusMessage } from '../ui/status-message'
import { CodeStep } from './code-step'
import { LINK_BUTTON } from './authClasses'
import { login } from '../../content/es'
import type { LoginFormApi } from '../../hooks/useLoginForm'

/** Pasos de «Continuar con Google»: elegir negocio (si el correo está en varios) y el código que llega al correo. */
@Component({
  selector: 'bva-google-step',
  imports: [Button, StatusMessage, CodeStep],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (google().stage() === 'choose') {
      <div class="flex flex-col gap-5">
        <div class="flex flex-col gap-1.5">
          <h2 class="text-[1.25rem]">{{ text.chooseTitle }}</h2>
          <p class="text-[0.925rem] text-muted">{{ text.chooseLead }}</p>
        </div>
        <div class="flex flex-col gap-2">
          @for (tenant of google().tenants(); track tenant.slug) {
            <bva-button variant="ghost" [disabled]="sending()" className="w-full justify-between" (click)="google().choose(tenant.slug)">{{ tenant.name }} →</bva-button>
          }
        </div>
        <div>
          <bva-status-message [tone]="tone()">{{ form().message() }}</bva-status-message>
        </div>
        <button type="button" [class]="link" class="self-start" (click)="google().cancel()">{{ text.back }}</button>
      </div>
    } @else {
      <bva-code-step
        id="login-email-code"
        [title]="text.codeTitle"
        [lead]="text.codeLead(google().email())"
        [label]="text.codeLabel"
        [value]="google().code()"
        [sending]="sending()"
        [submitLabel]="text.submit"
        [sendingLabel]="text.verifying"
        [message]="form().message()"
        [tone]="tone()"
        (edited)="google().setCode($event)"
        (submitted)="google().submit($event)"
      >
        <button type="button" [class]="link" [disabled]="google().resendIn() > 0 || google().resendsLeft() <= 0" (click)="google().resend()">
          {{ google().resendIn() > 0 ? text.resendIn(google().resendIn()) : text.resend }}
        </button>
        <button type="button" [class]="link" (click)="google().cancel()">{{ text.back }}</button>
      </bva-code-step>
    }
  `,
})
export class GoogleStep {
  readonly form = input.required<LoginFormApi>()
  protected readonly text = login.google
  protected readonly link = LINK_BUTTON
  protected readonly google = computed(() => this.form().google)
  protected readonly sending = computed(() => this.form().status() === 'sending' || this.form().status() === 'ok')
  protected readonly tone = computed(() => (this.form().status() === 'error' ? 'error' : 'neutral'))
}
