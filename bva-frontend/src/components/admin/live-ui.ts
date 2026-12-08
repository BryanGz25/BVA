import { ChangeDetectionStrategy, Component, ElementRef, afterEveryRender, input, output, viewChild } from '@angular/core'
import { StatusMessage } from '../ui/status-message'
import type { ActionState } from '../../hooks/useResource'
import { adminLive } from '../../content/es'

/** Piezas compartidas por las secciones del panel conectadas al servidor. */
export const BTN =
  'min-h-9 cursor-pointer rounded-md border px-3 text-xs font-semibold transition-colors disabled:cursor-progress disabled:opacity-50'
export const BTN_LINE = `${BTN} border-edge bg-surface text-fg hover:border-fg`
export const BTN_MAIN = `${BTN} border-blue bg-blue text-white hover:bg-blue-strong`
export const INPUT = 'min-h-10 rounded-md border border-edge bg-surface px-3 text-sm font-normal text-fg focus-visible:border-blue'

export { formatDay } from '../../utils/adminDates'
export const formatMoment = (iso: string) =>
  new Intl.DateTimeFormat('es-CR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(iso))

/** Resultado de la última acción, anunciado a lectores de pantalla. */
@Component({
  selector: 'bva-feedback',
  imports: [StatusMessage],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex empty:hidden' },
  template: `
    @if (state().message) {
      <bva-status-message [tone]="state().status === 'error' ? 'error' : 'ok'">{{ state().message }}</bva-status-message>
    }
  `,
})
export class Feedback {
  readonly state = input.required<ActionState>()
}

/** Anterior / siguiente; no se muestra si hay una sola página. */
@Component({
  selector: 'bva-pager',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (pages() > 1) {
      <nav [attr.aria-label]="text.page(page(), pages())" class="mt-4 flex items-center justify-between gap-3 text-sm text-dim">
        <button type="button" [disabled]="page() <= 1" (click)="changed.emit(page() - 1)" [class]="line">← {{ text.prev }}</button>
        <span>{{ text.page(page(), pages()) }}</span>
        <button type="button" [disabled]="page() >= pages()" (click)="changed.emit(page() + 1)" [class]="line">{{ text.next }} →</button>
      </nav>
    }
  `,
})
export class Pager {
  readonly page = input.required<number>()
  readonly pages = input.required<number>()
  readonly changed = output<number>()
  protected readonly text = adminLive
  protected readonly line = BTN_LINE
}

/** Lista desplegable con etiqueta visible. Las `<option>` van como contenido. */
@Component({
  selector: 'bva-select-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <label class="flex flex-col gap-1 text-xs font-semibold">
      {{ label() }}
      <select #select [disabled]="disabled()" (change)="changed.emit($any($event.target).value)" [class]="inputClass"><ng-content /></select>
    </label>
  `,
})
export class SelectField {
  readonly label = input.required<string>()
  readonly value = input.required<string>()
  readonly disabled = input(false)
  readonly changed = output<string>()
  private readonly select = viewChild.required<ElementRef<HTMLSelectElement>>('select')
  protected readonly inputClass = INPUT
  constructor() {
    // Las opciones llegan como contenido: el valor se fija después de dibujarlas.
    afterEveryRender(() => {
      const el = this.select().nativeElement
      if (el.value !== this.value()) el.value = this.value()
    })
  }
}

/** Campo de una línea con etiqueta visible. */
@Component({
  selector: 'bva-input-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <label class="flex flex-col gap-1 text-xs font-semibold">
      {{ label() }}
      <input [type]="type()" [value]="value()" [attr.aria-invalid]="error() ? true : null" (input)="changed.emit($any($event.target).value)" [class]="inputClass" />
      @if (error()) {
        <span role="alert" class="font-normal text-error">{{ error() }}</span>
      }
    </label>
  `,
})
export class InputField {
  readonly label = input.required<string>()
  readonly value = input.required<string>()
  readonly type = input('text')
  readonly error = input<string>()
  readonly changed = output<string>()
  protected readonly inputClass = INPUT
}
