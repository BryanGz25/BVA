import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { CrmRowItem } from '../crm/crm-row-item'
import { AgentAgenda } from './agent-agenda'
import { AgentAging } from './agent-aging'
import { AgentStock } from './agent-stock'
import { AgentPosts } from './agent-posts'
import { AgentMedia } from './agent-media'
import { AgentKnowledge } from './agent-knowledge'
import { BTN_LINE } from '../admin/live-ui'
import { useAgentPreviews } from '../../hooks/useAgentPreviews'
import type { AgentSectionCode } from '../../utils/tenantPanel'
import { agentSections } from '../../content/es'

/**
 * Lo que hace el agente, con los datos de la empresa: la agenda de la semana (citas), lo que le deben
 * (cobros), las existencias (inventario), las publicaciones por etapa (redes), sus imágenes
 * (multimedia), lo que el asistente sabe del catálogo (base de conocimiento) o una lista corta. Cada bloque lleva a su módulo.
 */
@Component({
  selector: 'bva-agent-data-preview',
  imports: [CrmRowItem, AgentAgenda, AgentAging, AgentStock, AgentPosts, AgentMedia, AgentKnowledge],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-4 empty:hidden' },
  template: `
    @for (list of p.lists(); track list.preview.title) {
      <section class="grid gap-2" [attr.aria-label]="list.preview.title">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h3 class="text-sm font-semibold">{{ list.preview.title }}</h3>
          <button type="button" [class]="line" (click)="goTab.emit(list.preview.tab)">{{ text.openModule }}</button>
        </div>
        @switch (list.status) {
          @case ('loading') {
            <p class="text-sm text-dim" aria-busy="true">…</p>
          }
          @case ('error') {
            <p class="text-sm text-error">{{ text.dataError }}</p>
          }
          @default {
            @switch (list.preview.view) {
              @case ('agenda') { <bva-agent-agenda [rows]="list.rows" /> }
              @case ('aging') { <bva-agent-aging [rows]="list.rows" /> }
              @case ('stock') { <bva-agent-stock [rows]="list.rows" /> }
              @case ('posts') { <bva-agent-posts [rows]="list.rows" /> }
              @case ('media') { <bva-agent-media [rows]="list.rows" /> }
              @case ('knowledge') { <bva-agent-knowledge [rows]="list.rows" /> }
              @default {
                @if (list.rows.length === 0) {
                  <p class="text-sm text-dim">{{ text.dataEmpty }}</p>
                } @else {
                  <ul class="m-0 grid list-none gap-2 p-0 md:grid-cols-2">
                    @for (row of list.rows; track row.id) {
                      <li class="contents"><bva-crm-row-item [resource]="list.preview.resource" [row]="row" [actions]="[]" /></li>
                    }
                  </ul>
                }
              }
            }
          }
        }
      </section>
    }
  `,
})
export class AgentDataPreview {
  readonly code = input.required<AgentSectionCode>()
  readonly modules = input.required<readonly string[]>()
  readonly goTab = output<string>()
  protected readonly text = agentSections
  protected readonly line = BTN_LINE
  protected readonly p = useAgentPreviews(() => this.code(), () => this.modules())
}
