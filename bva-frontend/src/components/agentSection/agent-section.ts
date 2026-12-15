import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core'
import { AdminCard } from '../admin/admin-card'
import { AgentOutput } from '../panel/agent-output'
import { PanelAgentForm } from '../panel/panel-agent-form'
import { AgentDataPreview } from './agent-data-preview'
import { AgentMissingNotice } from './agent-missing-notice'
import { AgentRunActions } from './agent-run-actions'
import { AgentRunHistory } from './agent-run-history'
import { AgentSupplierInvoices } from './agent-supplier-invoices'
import { AgentAutoCard } from './agent-auto-card'
import { AgentResultsCard } from './agent-results-card'
import { AgentResultDialog } from './agent-result-dialog'
import { BTN_LINE } from '../admin/live-ui'
import { useAgentSection } from '../../hooks/useAgentSection'
import { useAgentRunActions } from '../../hooks/useAgentRunActions'
import { useAgentSchedule } from '../../hooks/useAgentSchedule'
import { useAgentResults } from '../../hooks/useAgentResults'
import type { PanelAgent, TenantRole } from '../../services/tenantPanelService'
import type { AgentSectionCode } from '../../utils/tenantPanel'
import { agentSections } from '../../content/es'

/**
 * Sección de un agente comprado: lo que hace con los datos de la empresa (su agenda, sus cobros…),
 * pedirle algo puntual (el resultado sale en una ventana con sus acciones reales) y su historial.
 */
@Component({
  selector: 'bva-agent-section',
  imports: [AdminCard, AgentOutput, PanelAgentForm, AgentDataPreview, AgentMissingNotice, AgentRunActions, AgentRunHistory, AgentSupplierInvoices, AgentAutoCard, AgentResultsCard, AgentResultDialog],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-6' },
  template: `
    <bva-admin-card [title]="name()" [lead]="lead()">
      <div class="grid gap-5">
        <bva-agent-missing-notice [missing]="agent().missing" [canAsk]="role() !== 'agent'" (goTab)="goTab.emit($event)" />
        @if (code() === 'rag') {
          <div class="flex flex-wrap items-center justify-between gap-3 rounded-md border border-edge p-4 text-sm">
            <div class="min-w-0 flex-1 basis-72">
              <p class="m-0 font-semibold">{{ text.rag.title }}</p>
              <p class="m-0 mt-1 text-dim">{{ text.rag.text }}</p>
            </div>
            @if (role() !== 'viewer') {
              <button type="button" [class]="line" (click)="goTab.emit('whatsapp')">{{ text.rag.open }}</button>
            }
          </div>
        }
        @if (role() !== 'viewer') {
          <bva-agent-data-preview [code]="code()" [modules]="modules()" (goTab)="goTab.emit($event)" />
        }
      </div>
    </bva-admin-card>

    @if (measured()) {
      <bva-admin-card [title]="text.results.title">
        <bva-agent-results-card [r]="results" [canAct]="role() !== 'viewer'" [hasFollowUps]="followUps()" />
      </bva-admin-card>
    }

    <bva-admin-card [title]="text.auto.title">
      <bva-agent-auto-card [a]="auto" [canManage]="role() === 'owner' || role() === 'admin'" [bot]="code() === 'atencion' || code() === 'rag'" (view)="s.select($event)" />
    </bva-admin-card>

    @if (s.selected(); as run) {
      @if (run.output !== undefined && run.output !== null) {
        <bva-admin-card [title]="text.latest">
          <div class="grid gap-5">
            <bva-agent-output [output]="run.output" [reviewReason]="run.approvedAt ? null : run.reviewReason" />
            <bva-agent-run-actions
              [code]="code()" [actions]="agent().actions ?? []" [run]="run" [role]="role()" [s]="act"
              [approving]="s.approving() === run.id" (approve)="s.approve($event)" (goTab)="goTab.emit($event)"
            />
            @if (s.approveError()) {
              <p role="alert" class="m-0 text-sm text-error">{{ s.approveError() }}</p>
            }
          </div>
        </bva-admin-card>
      }
    }

    @if (code() === 'facturas') {
      <bva-admin-card [title]="text.invoices.title">
        <bva-agent-supplier-invoices [version]="invoiceVersion()" [canReview]="role() === 'owner' || role() === 'admin'" />
      </bva-admin-card>
    }

    <details class="group block min-w-0 rounded-lg border border-edge bg-surface p-6 text-fg shadow-sm" [open]="!measured() && !auto.schedule()">
      <summary class="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2">
        <span class="font-display text-xl font-semibold">{{ text.manual.title }}</span>
        <span [class]="line + ' group-open:hidden'">{{ text.manual.open }}</span>
      </summary>
      <div class="mt-5">
        @if (!configured()) {
          <p class="m-0 text-sm text-dim">{{ text.notConfigured }}</p>
        } @else if (!agent().canRun) {
          <p class="m-0 text-sm text-dim">{{ text.cannotRun }}</p>
        } @else {
          <bva-panel-agent-form [a]="s" [slug]="agent().slug" [showResult]="false" />
        }
      </div>
    </details>

    <bva-admin-card [title]="text.historyTitle">
      @if (role() === 'viewer') {
        <p class="mt-0 text-sm text-dim">{{ text.viewerNote }}</p>
      }
      <bva-agent-run-history [s]="s" />
    </bva-admin-card>

    <bva-agent-result-dialog [s]="s" [act]="act" [name]="name()" [code]="code()" [actions]="agent().actions ?? []" [role]="role()" (goTab)="goTo($event)" />
  `,
})
export class AgentSection {
  readonly agent = input.required<PanelAgent>()
  readonly role = input.required<TenantRole>()
  readonly modules = input.required<readonly string[]>()
  readonly configured = input(true)
  readonly goTab = output<string>()
  protected readonly text = agentSections
  protected readonly line = BTN_LINE
  protected readonly code = computed(() => this.agent().code as AgentSectionCode)
  protected readonly name = computed(() => this.text.names[this.code()] ?? this.agent().name)
  protected readonly lead = computed(() => this.text.leads[this.code()] ?? this.agent().description)
  protected readonly s = useAgentSection(() => this.agent())
  protected readonly auto = useAgentSchedule(() => this.agent().code, () => 0)
  /** Agentes que le escriben a clientes: su resultado se mide (₡ recuperados, citas confirmadas…). */
  protected readonly measured = computed(() => this.code() !== 'rrhh' || this.role() === 'owner' || this.role() === 'admin')
  protected readonly followUps = computed(() => ['cobros', 'citas', 'ventas'].includes(this.code()))
  protected readonly results = useAgentResults(() => this.agent().code)
  protected readonly act = useAgentRunActions(() => this.s.selected(), () => this.role() !== 'viewer')
  /** Al registrar una factura, la lista de facturas se vuelve a pedir. */
  /** Desde la ventana, ir a otra pestaña la cierra primero. */
  protected goTo(tab: string) {
    this.s.closePopup()
    this.goTab.emit(tab)
  }
  protected readonly invoiceVersion = computed(() => this.act.done().filter((a) => a.action === 'supplier_invoice').length)
}
