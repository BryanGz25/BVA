import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { layout } from '../../content/es'

// Tres trazos: el central y dos pseudo-elementos que se giran para formar la X al abrir.
const BAR =
  'relative block h-0.5 w-4.5 rounded-xs bg-current transition-[translate,rotate,background-color] duration-160 ease-brand before:absolute before:-top-1.5 before:block before:h-0.5 before:w-4.5 before:rounded-xs before:bg-current before:content-[""] before:transition-[translate,rotate] before:duration-160 before:ease-brand after:absolute after:top-1.5 after:block after:h-0.5 after:w-4.5 after:rounded-xs after:bg-current after:content-[""] after:transition-[translate,rotate] after:duration-160 after:ease-brand'
const BAR_OPEN = 'bg-transparent before:translate-y-1.5 before:rotate-45 after:-translate-y-1.5 after:-rotate-45'

/** Botón hamburguesa (solo visible en pantallas angostas). */
@Component({
  selector: 'bva-menu-toggle',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <button
      type="button"
      class="hidden size-11 cursor-pointer items-center justify-center rounded-md border border-line-dark bg-transparent text-white max-[860px]:inline-flex"
      [attr.aria-expanded]="open()"
      aria-controls="menu-principal"
      (click)="toggled.emit()"
    >
      <span [class]="bar + (open() ? ' ' + barOpen : '')" aria-hidden="true"></span>
      <span class="sr-only">{{ open() ? text.closeMenu : text.openMenu }}</span>
    </button>
  `,
})
export class MenuToggle {
  readonly open = input.required<boolean>()
  readonly toggled = output<void>()
  protected readonly text = layout
  protected readonly bar = BAR
  protected readonly barOpen = BAR_OPEN
}
