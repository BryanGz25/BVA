import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core'
import { BTN_LINE } from '../admin/live-ui'
import { agentSections } from '../../content/es'

/**
 * Aviso cuando a la empresa le falta el módulo con los datos del agente (o el que usa su acción):
 * dice cuál y lleva a Módulos para pedirlo.
 */
@Component({
  selector: 'bva-agent-missing-notice',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'empty:hidden' },
  template: `
    @if (lines().length) {
      <div role="note" class="flex flex-wrap items-center justify-between gap-3 rounded-md border border-amber-500/40 bg-amber-500/10 p-4 text-sm">
        <div class="grid min-w-0 flex-1 basis-72 gap-1">
          @for (line of lines(); track line) {
            <p class="m-0">{{ line }}</p>
          }
        </div>
        @if (canAsk()) {
          <button type="button" [class]="btn" (click)="goTab.emit('modulos')">{{ text.askModule }}</button>
        }
      </div>
    }
  `,
})
export class AgentMissingNotice {
  readonly missing = input<{ data: string[]; action: string | null } | undefined>()
  /** El colaborador no ve la pestaña de módulos. */
  readonly canAsk = input(true)
  readonly goTab = output<string>()
  protected readonly text = agentSections
  protected readonly btn = BTN_LINE
  protected readonly lines = computed(() => {
    const missing = this.missing()
    if (!missing) return []
    const name = (key: string) => this.text.moduleNames[key as keyof typeof this.text.moduleNames] ?? key
    return [
      ...(missing.data.length ? [this.text.missingData(missing.data.map(name).join(' o '))] : []),
      ...(missing.action ? [this.text.missingAction(name(missing.action))] : []),
    ]
  })
}
