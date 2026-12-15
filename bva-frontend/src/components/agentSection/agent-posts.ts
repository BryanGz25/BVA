import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { postBoard, type PostStage } from '../../utils/agentViews'
import { valueLabel, type CrmRow } from '../../utils/crm'
import { agentSections } from '../../content/es'

const DOT: Record<PostStage, string> = { draft: 'bg-zinc-400', in_review: 'bg-amber-500', approved: 'bg-emerald-500', rejected: 'bg-red-500' }

/** Redes: cada publicación en su etapa (borrador, revisión, aprobada, rechazada); las aprobadas con su fecha de salida. */
@Component({
  selector: 'bva-agent-posts',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    @if (total() === 0) {
      <p class="m-0 text-sm text-dim">{{ text.empty }}</p>
    } @else {
      <ol class="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 xl:grid-cols-4">
        @for (column of board(); track column.stage) {
          <li class="grid min-w-0 content-start gap-2 rounded-md bg-subtle/60 p-2.5">
            <p class="m-0 flex items-center gap-2 px-0.5 text-xs font-semibold">
              <span aria-hidden="true" [class]="'size-2 shrink-0 rounded-full ' + dot[column.stage]"></span>
              {{ text.stages[column.stage] }}
              <span class="ml-auto tabular-nums text-dim">{{ column.items.length }}</span>
            </p>
            @for (post of column.items; track post.id) {
              <article class="grid gap-0.5 rounded-md border border-edge bg-surface p-2.5 text-sm">
                <span class="text-xs font-semibold text-dim">{{ label(post.network) }}</span>
                <span class="min-w-0 font-semibold wrap-break-word">{{ post.title }}</span>
                @if (column.stage === 'approved') {
                  <span [class]="'text-xs ' + (post.when ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-300')">{{ post.when || text.noDate }}</span>
                }
              </article>
            } @empty {
              <p class="m-0 px-0.5 text-xs text-dim">{{ text.none }}</p>
            }
          </li>
        }
      </ol>
    }
  `,
})
export class AgentPosts {
  readonly rows = input.required<readonly CrmRow[]>()
  protected readonly text = agentSections.views.posts
  protected readonly dot = DOT
  protected readonly board = computed(() => postBoard(this.rows()))
  protected readonly total = computed(() => this.board().reduce((sum, column) => sum + column.items.length, 0))
  protected label(value: string) {
    return valueLabel(value)
  }
}
