import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core'
import { AgentWhatsappList } from './agent-whatsapp-list'
import { BTN_LINE, BTN_MAIN } from '../admin/live-ui'
import { ACTION_TAB } from '../../config/agentSections'
import type { AgentRunActionsState } from '../../hooks/useAgentRunActions'
import type { AgentActionKind } from '../../services/agentWorkService'
import type { AgentRunView, TenantRole } from '../../services/tenantPanelService'
import { doneMode, isInvoice, usable, whatsappItems } from '../../utils/agentActions'
import { agentSections } from '../../content/es'

/**
 * Lo que se hace con un resultado: enviar sus mensajes por WhatsApp o, según el agente, guardar los
 * borradores, el PDF, la factura o asignar las rutas. Lo que quedó en revisión primero se aprueba.
 */
@Component({
  selector: 'bva-agent-run-actions',
  imports: [AgentWhatsappList],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-3 empty:hidden' },
  template: `
    @if (kind(); as action) {
      <h3 class="text-sm font-semibold">{{ text.title }}</h3>
      @if (!ready()) {
        <div class="flex flex-wrap items-center gap-3 rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
          <p class="m-0 min-w-0 flex-1 basis-60">{{ rights().approve ? sections.approveFirst : sections.approveOwner }}</p>
          @if (rights().approve) {
            <button type="button" [class]="main" [disabled]="approving()" (click)="approve.emit(run().id)">{{ approving() ? sections.approving : sections.approve }}</button>
          }
        </div>
      } @else if (action === 'whatsapp') {
        <bva-agent-whatsapp-list [items]="messages()" [s]="s()" [canAct]="role() !== 'viewer'" [askPhone]="code() === 'atencion'" />
      } @else if (action === 'supplier_invoice' && !invoice()) {
        <p class="m-0 text-sm text-dim">{{ text.notInvoice }}</p>
      } @else {
        <div class="flex flex-wrap items-center gap-3">
          @if (done(action)) {
            <span class="text-sm font-semibold text-success">✓ {{ doneText(action) }}</span>
          } @else {
            <button type="button" [class]="main" [disabled]="!rights().approve || s().busy() !== null" (click)="s().perform(action)">
              {{ s().busy() ? text.working : label(action) }}
            </button>
            @if (!rights().approve) {
              <span class="text-xs text-dim">{{ text.manageOnly }}</span>
            }
          }
          @if (tab(action); as target) {
            <button type="button" [class]="line" (click)="goTab.emit(target)">{{ text.goTo[target] }}</button>
          }
        </div>
      }
      @if (s().blockedLink(); as link) {
        <p class="m-0 text-sm">{{ text.popupBlocked }} <a [href]="link" target="_blank" rel="noopener noreferrer" class="font-semibold text-blue-strong underline dark:text-blue-soft">{{ text.openLink }} ↗</a></p>
      }
      @if (s().message(); as m) {
        <p role="alert" class="m-0 text-sm" [class.text-error]="m.tone === 'error'">{{ m.text }}</p>
      }
    }
  `,
})
export class AgentRunActions {
  readonly code = input.required<string>()
  readonly actions = input.required<readonly string[]>()
  readonly run = input.required<AgentRunView>()
  readonly role = input.required<TenantRole>()
  readonly s = input.required<AgentRunActionsState>()
  readonly approving = input(false)
  readonly approve = output<string>()
  readonly goTab = output<string>()
  protected readonly text = agentSections.actions
  protected readonly sections = agentSections
  protected readonly line = BTN_LINE
  protected readonly main = BTN_MAIN
  /** Aprobar y guardar (borradores, PDF, factura, rutas): dueño o administrador, como en la API. */
  protected readonly rights = computed(() => ({ approve: ['owner', 'admin'].includes(this.role()) }))
  /** Cada agente tiene una acción (la API lo dice); sin acción no se muestra nada. */
  protected readonly kind = computed(() => (this.actions()[0] as AgentActionKind | undefined) ?? null)
  protected readonly ready = computed(() => usable(this.run()))
  protected readonly messages = computed(() => whatsappItems(this.code(), this.run().output))
  protected readonly invoice = computed(() => isInvoice(this.run().output))
  protected readonly done = (action: AgentActionKind) => doneMode(this.s().done(), action) !== null
  protected readonly tab = (action: AgentActionKind) => ACTION_TAB[action] ?? null
  protected readonly label = (action: AgentActionKind) => (this.text as unknown as Record<string, string>)[action] ?? action
  protected doneText(action: AgentActionKind): string {
    const done = this.s().done().find((a) => a.action === action)
    const count = Number(this.s().lastOutcome()?.count ?? done?.ref ?? 0)
    if (action === 'social_drafts') return this.text.socialDone(count)
    if (action === 'assign_dispatches') return this.text.dispatchDone(count)
    if (action === 'supplier_invoice') return this.text.invoiceDone
    return this.text.fileDone
  }
}
