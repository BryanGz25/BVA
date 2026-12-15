import { ChangeDetectionStrategy, Component, ElementRef, input, output, viewChild } from '@angular/core'
import { AgentOutput } from '../panel/agent-output'
import { AgentRunActions } from './agent-run-actions'
import { BTN_LINE } from '../admin/live-ui'
import { useModalDialog } from '../../hooks/useModalDialog'
import type { AgentSectionState } from '../../hooks/useAgentSection'
import type { AgentRunActionsState } from '../../hooks/useAgentRunActions'
import type { TenantRole } from '../../services/tenantPanelService'
import { agentSections } from '../../content/es'

/**
 * Ventana emergente de un pedido al agente: se abre al enviarlo, muestra que está trabajando y luego
 * el resultado con lo que se puede hacer con él (enviar, guardar, aprobar).
 */
@Component({
  selector: 'bva-agent-result-dialog',
  imports: [AgentOutput, AgentRunActions],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <dialog
      #dialog
      (close)="s().closePopup()"
      [attr.aria-label]="text.title(name())"
      class="m-auto max-h-[90svh] w-[min(94vw,760px)] max-w-none overflow-y-auto overscroll-contain rounded-lg border border-edge bg-surface p-0 text-fg shadow-2xl backdrop:bg-[rgba(10,10,11,0.6)] backdrop:backdrop-blur-sm"
    >
      <div class="grid gap-5 p-6 max-sm:p-4">
        <header class="flex items-start justify-between gap-3">
          <h2 class="font-display text-xl font-semibold">{{ text.title(name()) }}</h2>
          <button type="button" [class]="line" (click)="s().closePopup()">{{ text.close }}</button>
        </header>
        @switch (s().state().status) {
          @case ('sending') {
            <p class="m-0 flex items-center gap-3 py-6 text-sm text-dim" role="status" aria-busy="true">
              <span aria-hidden="true" class="size-5 animate-spin rounded-full border-2 border-edge border-t-blue"></span>
              {{ text.working }}
            </p>
          }
          @case ('error') {
            <p role="alert" class="m-0 rounded-md bg-red-500/10 p-4 text-sm text-error dark:text-red-300">{{ s().state().message }}</p>
          }
          @default {
            @if (s().selected(); as run) {
              @if (run.output !== undefined && run.output !== null) {
                <bva-agent-output [output]="run.output" [reviewReason]="run.approvedAt ? null : run.reviewReason" />
                <bva-agent-run-actions
                  [code]="code()" [actions]="actions()" [run]="run" [role]="role()" [s]="act()"
                  [approving]="s().approving() === run.id" (approve)="s().approve($event)" (goTab)="goTab.emit($event)"
                />
              } @else {
                <p class="m-0 text-sm">{{ s().state().message }}</p>
              }
            }
            @if (s().approveError()) {
              <p role="alert" class="m-0 text-sm text-error">{{ s().approveError() }}</p>
            }
          }
        }
      </div>
    </dialog>
  `,
})
export class AgentResultDialog {
  readonly s = input.required<AgentSectionState>()
  readonly act = input.required<AgentRunActionsState>()
  readonly name = input.required<string>()
  readonly code = input.required<string>()
  readonly actions = input.required<readonly string[]>()
  readonly role = input.required<TenantRole>()
  readonly goTab = output<string>()
  protected readonly text = agentSections.popup
  protected readonly line = BTN_LINE
  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog')
  constructor() {
    useModalDialog(
      () => this.dialog()?.nativeElement,
      () => this.s().popup(),
    )
  }
}
