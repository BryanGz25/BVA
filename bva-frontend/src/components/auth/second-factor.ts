import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { CodeStep } from './code-step'
import { RecoveryCodes } from './recovery-codes'
import { LINK_BUTTON } from './authClasses'
import { login } from '../../content/es'
import { groupKey, qrPath } from '../../utils/totpDisplay'
import type { LoginFormApi } from '../../hooks/useLoginForm'

/** Segundo factor del equipo de BVA: código de la app, configuración de la primera vez y códigos de recuperación. */
@Component({
  selector: 'bva-second-factor',
  imports: [CodeStep, RecoveryCodes],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @switch (second().stage()) {
      @case ('verify') {
        <bva-code-step
          id="login-code"
          [title]="text.title"
          [lead]="second().recoveryMode() ? text.recoveryLead : text.verifyLead"
          [label]="second().recoveryMode() ? text.recoveryLabel : text.codeLabel"
          [value]="second().code()"
          [recovery]="second().recoveryMode()"
          [sending]="sending()"
          [submitLabel]="text.submit"
          [sendingLabel]="text.verifying"
          [message]="form().message()"
          [tone]="tone()"
          (edited)="second().setCode($event)"
          (submitted)="second().submit($event)"
        >
          <button type="button" [class]="link" (click)="second().toggleRecovery()">{{ second().recoveryMode() ? text.useApp : text.useRecovery }}</button>
          <button type="button" [class]="link" (click)="second().cancel()">{{ text.back }}</button>
        </bva-code-step>
      }
      @case ('setup') {
        <bva-code-step
          id="login-code"
          [title]="text.setup.title"
          [lead]="text.setup.lead"
          [label]="text.codeLabel"
          [value]="second().code()"
          [sending]="sending()"
          [submitLabel]="text.setup.confirm"
          [sendingLabel]="text.verifying"
          [message]="form().message()"
          [tone]="tone()"
          (edited)="second().setCode($event)"
          (submitted)="second().submit($event)"
        >
          <div above class="flex flex-col gap-3 text-[0.9rem]">
            <p>{{ text.setup.step1 }}</p>
            <p>{{ text.setup.step2 }}</p>
            @if (qr().path) {
              <svg
                class="mx-auto h-48 w-48 rounded-md bg-white"
                [attr.viewBox]="'0 0 ' + qr().size + ' ' + qr().size"
                shape-rendering="crispEdges"
                role="img"
                [attr.aria-label]="text.setup.qrLabel"
              >
                <path [attr.d]="qr().path" fill="#0A0A0B" />
              </svg>
            }
            @if (second().secret()) {
              <p>{{ text.setup.orKey }}</p>
              <div class="flex flex-col gap-2 rounded-md bg-mist p-4">
                <span class="text-[0.75rem] font-semibold tracking-[0.12em] text-muted uppercase">{{ text.setup.keyLabel }}</span>
                <code class="font-mono text-[1.05rem] font-semibold tracking-wider break-all select-all">{{ key() }}</code>
                <button type="button" [class]="link" class="self-start" (click)="second().copy('key')">{{ second().copied() === 'key' ? text.setup.copied : text.setup.copy }}</button>
                <p class="text-[0.8rem] text-muted">{{ text.setup.uriLabel }} <span class="break-all select-all">{{ second().otpauthUrl() }}</span></p>
              </div>
            }
            <p>{{ text.setup.step3 }}</p>
          </div>
          <button type="button" [class]="link" (click)="second().cancel()">{{ text.back }}</button>
        </bva-code-step>
      }
      @case ('recovery') {
        <bva-recovery-codes [second]="second()" />
      }
    }
  `,
})
export class SecondFactor {
  readonly form = input.required<LoginFormApi>()
  protected readonly text = login.twoStep
  protected readonly link = LINK_BUTTON
  protected readonly second = computed(() => this.form().second)
  protected readonly key = computed(() => groupKey(this.second().secret()))
  protected readonly qr = computed(() => qrPath(this.second().otpauthUrl()))
  protected readonly sending = computed(() => this.form().status() === 'sending' || this.form().status() === 'ok')
  protected readonly tone = computed(() => (this.form().status() === 'error' ? 'error' : 'neutral'))
}
