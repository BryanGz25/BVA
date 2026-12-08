import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { PanelSegment } from './panel-segment'
import { greetName, passInitials, type PassView } from '../../../utils/authPass'
import { login } from '../../../content/es'

const text = login.pass

/** Alturas fijas de las barras del gráfico de ejemplo y su entrada escalonada. */
const BARS = ['h-[42%]', 'h-[64%]', 'h-[50%]', 'h-[78%]', 'h-[60%]', 'h-[92%]', 'h-[70%]'] as const
const BAR_DELAYS = [
  '[animation-delay:0ms]',
  '[animation-delay:70ms]',
  '[animation-delay:140ms]',
  '[animation-delay:210ms]',
  '[animation-delay:280ms]',
  '[animation-delay:350ms]',
  '[animation-delay:420ms]',
] as const

/** Contenido del panel en miniatura: saludo (2.ª parte), cifras y gráfico de la semana (3.ª parte). */
@Component({
  selector: 'bva-panel-main',
  imports: [PanelSegment],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex min-w-0 flex-1 flex-col gap-3' },
  template: `
    <bva-panel-segment [on]="lit() >= 2" className="flex items-center justify-between gap-3">
      <div class="flex min-w-0 flex-col">
        @for (n of [name()]; track n) {
          <p class="truncate font-display text-[1.05rem] font-bold animate-[fade-in_240ms_ease-out_both]">
            {{ n ? text.panel.greeting(n) : text.panel.greeting('…') }}
          </p>
        }
        <p class="text-[0.72rem] text-muted-on-dark">{{ text.panel.today }}</p>
      </div>
      <span class="grid size-8 shrink-0 place-items-center rounded-full border border-(--pass) bg-(--pass)/20 text-[0.7rem] font-bold">{{ initials() }}</span>
    </bva-panel-segment>

    <bva-panel-segment [on]="charts()" className="grid grid-cols-3 gap-2">
      @for (kpi of text.panel.kpis; track kpi.label) {
        <div class="flex min-w-0 flex-col gap-0.5 rounded-sm bg-black/30 p-2.5">
          <span class="truncate text-[0.62rem] text-muted-on-dark">{{ kpi.label }}</span>
          <span class="font-display text-[1rem] font-bold">{{ kpi.value }}</span>
        </div>
      }
    </bva-panel-segment>

    <bva-panel-segment [on]="charts()" className="flex flex-col gap-2 rounded-sm bg-black/30 p-3 max-[560px]:hidden">
      <span class="text-[0.62rem] text-muted-on-dark">{{ text.panel.chart }}</span>
      <div class="flex h-20 items-end gap-1.5 max-[960px]:h-14">
        @for (height of bars; track $index) {
          <span class="flex h-full flex-1 flex-col justify-end gap-1">
            <span
              [class]="'block w-full ' + height + ' origin-bottom rounded-t-[3px] bg-[linear-gradient(180deg,var(--pass),rgba(255,255,255,0.08))] ' + (charts() ? 'animate-bar-rise motion-reduce:animate-none ' + delays[$index] : '')"
            ></span>
            <span class="text-center text-[0.55rem] text-muted-on-dark">{{ text.panel.days[$index] }}</span>
          </span>
        }
      </div>
    </bva-panel-segment>
  `,
})
export class PanelMain {
  readonly view = input.required<PassView>()
  readonly lit = input.required<number>()
  protected readonly text = text
  protected readonly bars = BARS
  protected readonly delays = BAR_DELAYS
  protected readonly name = computed(() => greetName(this.view().person, text.person))
  protected readonly charts = computed(() => this.lit() >= 3)
  protected readonly initials = computed(() => passInitials(this.name()) || '·')
}
