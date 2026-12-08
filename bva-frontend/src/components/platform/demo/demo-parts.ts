import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { Logo } from '../../brand/logo'
import { PlayMarker } from '../../ui/play-marker'
import { platform } from '../../../content/es'
import { DEMO_CARD, DEMO_CARD_LINE, DEMO_COLUMN_TITLE } from './demoStyles'

const { demo } = platform

const colones = new Intl.NumberFormat('es-CR', { style: 'currency', currency: 'CRC', maximumFractionDigits: 0 })

/** Barra superior: marca, buscador y botón "Nuevo" (se hunde cuando el cursor lo pulsa). */
@Component({
  selector: 'bva-demo-topbar',
  imports: [Logo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex items-center gap-[0.8em] border-b border-line-dark px-[1.4em] py-[0.9em]' },
  template: `
    <bva-logo [size]="18" tone="light" />
    <span class="font-display font-bold">{{ demo.product }}</span>
    <span class="ml-[2em] flex-[0_1_26em] rounded-[0.6em] bg-ink-soft px-[1em] py-[0.45em] text-muted-on-dark max-[760px]:hidden">{{ demo.search }}</span>
    <span
      class="ml-auto rounded-[0.6em] bg-blue px-[1.1em] py-[0.5em] font-semibold transition-transform duration-160 ease-brand"
      [class.bg-blue-strong]="pressed()"
      [class.transform-[scale(0.9)]]="pressed()"
    >{{ demo.newButton }}</span>
  `,
})
export class DemoTopbar {
  readonly pressed = input(false)
  protected readonly demo = demo
}

/** Menú lateral; el ítem activo sigue a la acción de la demo. */
@Component({
  selector: 'bva-demo-sidebar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-[0.3em] border-r border-line-dark px-[0.8em] py-[1.4em] max-[760px]:hidden' },
  template: `
    @for (item of demo.menu; track item; let index = $index) {
      <span
        class="rounded-[0.5em] px-[0.9em] py-[0.55em] transition-[background-color,color] duration-300 ease-brand"
        [class]="index === active() ? 'bg-blue font-semibold text-white' : 'text-muted-on-dark'"
      >{{ item }}</span>
    }
  `,
})
export class DemoSidebar {
  readonly active = input(0)
  protected readonly demo = demo
}

/** Indicadores: al cambiar un valor, el número entra con un pequeño destello. */
@Component({
  selector: 'bva-demo-stats',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid grid-cols-3 gap-[1em]' },
  template: `
    @for (label of demo.stats; track label; let index = $index) {
      <div class="flex flex-col gap-[0.3em] rounded-[0.8em] border border-line-dark bg-ink-soft px-[1em] py-[0.9em]">
        <span class="text-[0.85em] text-muted-on-dark">{{ label }}</span>
        @for (v of [values()[index]]; track v) {
          <span class="animate-tick font-display text-[1.6em] font-bold">{{ format(v ?? 0, index) }}</span>
        }
      </div>
    }
  `,
})
export class DemoStats {
  readonly values = input.required<readonly number[]>()
  protected readonly demo = demo
  protected format(value: number, index: number) {
    return index === 2 ? colones.format(value) : String(value)
  }
}

const LIVE_HIDDEN = 'transform-[translateX(calc(var(--col)*(100%+1em)))_translateY(0.8em)_scale(0.92)] opacity-0'
const LIVE_VISIBLE = 'transform-[translateX(calc(var(--col)*(100%+1em)))] opacity-100'
const LIVE_CARD =
  'absolute bottom-[1em] left-[1em] w-[calc((100%-4em)/3)] border-blue [box-shadow:0_0.8em_2em_-0.8em_rgba(47,91,255,0.8)] [transition:transform_900ms_var(--ease-brand),opacity_400ms_var(--ease-brand),border-color_400ms_var(--ease-brand)]'

/** Tablero de ventas tipo kanban. La tarjeta en vivo entra en "Nuevos" y se desliza hasta cerrarse. */
@Component({
  selector: 'bva-demo-board',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'relative grid grid-cols-3 gap-[1em] rounded-[0.8em] border border-line-dark bg-[rgba(24,24,27,0.6)] px-[1em] pt-[1em] pb-[5.6em]' },
  template: `
    @for (item of demo.columns; track item.title) {
      <div class="flex flex-col gap-[0.6em]">
        <span [class]="columnTitle">{{ item.title }}</span>
        @for (card of item.cards; track card) {
          <span [class]="cardClass"><span [class]="cardLine + ' w-2/5'"></span>{{ card }}</span>
        }
      </div>
    }
    <span [class]="cardClass + ' ' + liveCard + ' ' + (column() !== null ? liveVisible : liveHidden)" [style.--col]="column() ?? 0">
      <span [class]="cardLine + ' ' + (done() ? 'w-full' : 'w-2/5')"></span>
      <strong>{{ demo.liveCard.name }}</strong>
      <span [class]="done() ? 'font-semibold text-blue-soft' : 'text-muted-on-dark'">{{ done() ? demo.liveCard.done : demo.liveCard.detail }}</span>
    </span>
  `,
})
export class DemoBoard {
  readonly column = input<number | null>(null)
  readonly done = input(false)
  protected readonly demo = demo
  protected readonly cardClass = DEMO_CARD
  protected readonly cardLine = DEMO_CARD_LINE
  protected readonly columnTitle = DEMO_COLUMN_TITLE
  protected readonly liveCard = LIVE_CARD
  protected readonly liveVisible = LIVE_VISIBLE
  protected readonly liveHidden = LIVE_HIDDEN
}

/** Gráfica de barras de la semana: las barras crecen cuando entran ventas nuevas. */
@Component({
  selector: 'bva-demo-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-[0.8em] rounded-[0.8em] border border-line-dark bg-[rgba(24,24,27,0.6)] p-[1em] max-[760px]:hidden' },
  template: `
    <span [class]="columnTitle">{{ demo.chartTitle }}</span>
    <div class="grid min-h-[9em] flex-1 grid-cols-7 items-end gap-[0.5em]">
      @for (height of bars(); track $index) {
        <span class="flex h-full flex-col items-center justify-end gap-[0.4em]">
          <span
            class="h-[8em] w-full origin-bottom rounded-[0.35em_0.35em_0.15em_0.15em] bg-[linear-gradient(180deg,var(--color-blue-soft),var(--color-blue))] transition-transform duration-1100 ease-brand"
            [style.transform]="'scaleY(' + height + ')'"
          ></span>
          <span class="text-[0.75em] text-muted-on-dark">{{ demo.days[$index] }}</span>
        </span>
      }
    </div>
  `,
})
export class DemoChart {
  readonly bars = input.required<readonly number[]>()
  protected readonly demo = demo
  protected readonly columnTitle = DEMO_COLUMN_TITLE
}

/** Notificación automática que entra por la derecha en su cuadro. */
@Component({
  selector: 'bva-demo-toast',
  imports: [PlayMarker],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (index() !== null) {
      @for (k of [frameKey()]; track k) {
        <span
          class="absolute top-[4.2em] right-[1.4em] inline-flex animate-toast-in items-center gap-[0.6em] rounded-[0.7em] bg-white px-[1.1em] py-[0.8em] font-semibold text-ink [box-shadow:0_1.2em_2.4em_-1em_rgba(0,0,0,0.6)]"
        >
          <bva-play-marker size="sm" />
          {{ demo.toasts[index()!] }}
        </span>
      }
    }
  `,
})
export class DemoToast {
  readonly index = input<number | null>(null)
  readonly frameKey = input(0)
  protected readonly demo = demo
}

/** Puntero que se desliza entre los elementos; al hacer clic deja una onda. */
@Component({
  selector: 'bva-demo-cursor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'absolute z-2 size-5.5 transition-[left,top] duration-900 ease-brand filter-[drop-shadow(0_2px_4px_rgba(0,0,0,0.5))]',
    '[style.left.%]': 'position()[0]',
    '[style.top.%]': 'position()[1]',
  },
  template: `
    @if (click()) {
      @for (k of [frameKey()]; track k) {
        <span class="absolute -top-3.5 -left-3.5 size-9 animate-ripple rounded-full border-2 border-blue-soft"></span>
      }
    }
    <svg viewBox="0 0 24 24" width="22" height="22">
      <path d="M5 3l14 8-6.2 1.6L10 19z" fill="#FFFFFF" stroke="#0A0A0B" stroke-width="1.5" stroke-linejoin="round" />
    </svg>
  `,
})
export class DemoCursor {
  readonly position = input.required<readonly [number, number]>()
  readonly click = input(false)
  readonly frameKey = input(0)
}
