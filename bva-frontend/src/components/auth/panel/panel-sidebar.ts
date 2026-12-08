import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { PanelSegment } from './panel-segment'
import { passInitials, type PassView } from '../../../utils/authPass'
import { login } from '../../../content/es'

const text = login.pass

/** Barra lateral del panel en miniatura: marca del negocio (iniciales y color) y el menú. */
@Component({
  selector: 'bva-panel-sidebar',
  imports: [PanelSegment],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <bva-panel-segment [on]="on()" className="flex w-38 shrink-0 flex-col gap-4 rounded-md bg-black/30 p-3 max-[560px]:hidden">
      <div class="flex items-center gap-2">
        <span class="grid size-8 shrink-0 place-items-center rounded-sm bg-(--pass) font-display text-[0.75rem] font-bold text-white shadow-[0_0_18px_-2px_var(--pass)]">{{ initials() }}</span>
        @for (t of [view().title]; track t) {
          <span class="truncate font-display text-[0.8rem] font-bold animate-[fade-in_240ms_ease-out_both]">{{ t }}</span>
        }
      </div>
      <ul class="m-0 flex list-none flex-col gap-1 p-0 text-[0.72rem]">
        @for (item of nav; track item; let i = $index) {
          <li [class]="'flex items-center gap-2 rounded-sm px-2 py-1.5 ' + (i === 0 ? 'bg-(--pass)/20 text-white' : 'text-muted-on-dark')">
            <span [class]="'size-1.5 rounded-full ' + (i === 0 ? 'bg-(--pass)' : 'bg-white/25')"></span>
            {{ item }}
          </li>
        }
      </ul>
    </bva-panel-segment>
  `,
})
export class PanelSidebar {
  readonly view = input.required<PassView>()
  readonly on = input.required<boolean>()
  protected readonly nav = text.panel.nav
  protected readonly initials = computed(() => passInitials(this.view().title === text.placeholderName ? '' : this.view().title) || '··')
}
