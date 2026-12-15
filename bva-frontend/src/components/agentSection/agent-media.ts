import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { LucideImage, LucideImageOff, LucideVideo } from '@lucide/angular'
import { mediaGallery } from '../../utils/agentViews'
import { valueLabel, type CrmRow } from '../../utils/crm'
import { agentSections } from '../../content/es'

/**
 * Multimedia: cada publicación con su imagen o video, y primero las que aún no tienen (las que el
 * agente puede ilustrar). No carga las imágenes externas: solo dice qué tiene cada una.
 */
@Component({
  selector: 'bva-agent-media',
  imports: [LucideImage, LucideImageOff, LucideVideo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-3' },
  template: `
    @if (gallery().items.length === 0) {
      <p class="m-0 text-sm text-dim">{{ text.empty }}</p>
    } @else {
      @if (gallery().missing > 0) {
        <p class="m-0"><span class="rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-300">{{ text.missing(gallery().missing) }}</span></p>
      } @else {
        <p class="m-0 text-sm text-emerald-700 dark:text-emerald-300">{{ text.complete }}</p>
      }
      <ul class="m-0 grid list-none grid-cols-2 gap-3 p-0 sm:grid-cols-3 lg:grid-cols-4">
        @for (item of gallery().items; track item.id) {
          <li class="grid min-w-0 content-start gap-1.5 text-sm">
            <span
              [class]="'grid aspect-[4/3] place-items-center rounded-md ' + (item.kind === 'none' ? 'border-2 border-dashed border-amber-500/60 text-amber-700 dark:text-amber-300' : 'bg-blue/10 text-blue-strong dark:text-blue-soft')"
            >
              @switch (item.kind) {
                @case ('image') { <svg lucideImage aria-hidden="true" class="size-7"></svg> }
                @case ('video') { <svg lucideVideo aria-hidden="true" class="size-7"></svg> }
                @default { <svg lucideImageOff aria-hidden="true" class="size-7"></svg> }
              }
              <span class="sr-only">{{ text.kinds[item.kind] }}</span>
            </span>
            <span class="min-w-0 leading-snug font-semibold wrap-break-word">{{ item.title }}</span>
            <span class="text-xs text-dim">{{ label(item.network) }} · {{ text.kinds[item.kind] }}</span>
          </li>
        }
      </ul>
    }
  `,
})
export class AgentMedia {
  readonly rows = input.required<readonly CrmRow[]>()
  protected readonly text = agentSections.views.media
  protected readonly gallery = computed(() => mediaGallery(this.rows()))
  protected label(value: string) {
    return valueLabel(value)
  }
}
