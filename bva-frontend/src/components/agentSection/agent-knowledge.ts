import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { LucideCircleCheck } from '@lucide/angular'
import { knowledgeReadiness } from '../../utils/agentViews'
import type { CrmRow } from '../../utils/crm'
import { agentSections } from '../../content/es'

/**
 * Base de conocimiento: qué tan listo está el catálogo para que el asistente responda. Arriba lo que
 * le falta (precio o descripción), que es lo que no sabrá contestar.
 */
@Component({
  selector: 'bva-agent-knowledge',
  imports: [LucideCircleCheck],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-3' },
  template: `
    @if (k().total === 0) {
      <p class="m-0 text-sm text-dim">{{ text.empty }}</p>
    } @else {
      <div class="grid gap-1.5">
        <p class="m-0 text-sm font-semibold">{{ text.ready(k().ready, k().total) }}</p>
        <span aria-hidden="true" class="h-2 overflow-hidden rounded-full bg-subtle">
          <span class="block h-full rounded-full bg-emerald-500" [style.width.%]="k().share * 100"></span>
        </span>
      </div>
      <ul class="m-0 grid list-none gap-2 p-0 sm:grid-cols-2">
        @for (item of k().items; track item.id) {
          <li class="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-md border border-edge px-3 py-2 text-sm">
            <span class="min-w-0 font-semibold wrap-break-word">{{ item.name }}</span>
            @if (item.gaps.length === 0) {
              <span class="inline-flex items-center gap-1 text-xs text-emerald-700 dark:text-emerald-300"><svg lucideCircleCheck aria-hidden="true" class="size-3.5"></svg>{{ text.ok }}</span>
            } @else {
              <span class="flex flex-wrap gap-1">
                @for (gap of item.gaps; track gap) {
                  <span class="rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-300">{{ text.gaps[gap] }}</span>
                }
              </span>
            }
          </li>
        }
      </ul>
    }
  `,
})
export class AgentKnowledge {
  readonly rows = input.required<readonly CrmRow[]>()
  protected readonly text = agentSections.views.knowledge
  protected readonly k = computed(() => knowledgeReadiness(this.rows()))
}
