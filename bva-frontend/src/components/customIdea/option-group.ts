import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core'
import type { IdeaOption } from '../../content/es'

/**
 * Grupo de opciones del asistente de ideas, accesible como casillas o como radio según `multiple`.
 * Sirve para cualquier pregunta: las opciones salen de content/es.ts.
 */
@Component({
  selector: 'bva-option-group',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <fieldset class="m-0 flex flex-col gap-2.5 border-0 p-0">
      <legend class="mb-1 text-[0.9rem] font-semibold">{{ legend() }}</legend>
      <div [attr.role]="multiple() ? 'group' : 'radiogroup'" [attr.aria-label]="legend()" [class]="cards() ? 'grid grid-cols-2 gap-2.5 max-[520px]:grid-cols-1' : 'flex flex-wrap gap-2'">
        @for (option of options(); track option.id) {
          @let on = selected().includes(option.id);
          <button
            type="button"
            [attr.role]="multiple() ? 'checkbox' : 'radio'"
            [attr.aria-checked]="on"
            (click)="picked.emit(option.id)"
            [class]="'flex cursor-pointer gap-2.5 rounded-md border text-left transition-[border-color,background-color,box-shadow,transform] duration-160 ease-brand active:scale-[0.98] ' + (on ? 'border-blue bg-[rgba(47,91,255,0.08)] shadow-[0_0_0_3px_rgba(47,91,255,0.15)]' : 'border-line bg-white hover:border-ink') + ' ' + (cards() ? 'items-start p-3.5' : 'min-h-10 items-center px-3.5 py-2')"
          >
            <span aria-hidden="true" [class]="'mt-0.5 grid size-5 shrink-0 place-items-center border text-[0.7rem] font-bold ' + (multiple() ? 'rounded-sm' : 'rounded-full') + ' ' + (on ? 'border-blue bg-blue text-white' : 'border-line')">{{ on ? '✓' : '' }}</span>
            <span class="flex flex-col gap-0.5">
              <span class="text-[0.9rem] leading-snug font-semibold">{{ option.label }}</span>
              @if (cards() && option.hint) {
                <span class="text-[0.8rem] leading-snug text-muted">{{ option.hint }}</span>
              }
            </span>
          </button>
        }
      </div>
    </fieldset>
  `,
})
export class OptionGroup {
  readonly legend = input.required<string>()
  readonly options = input.required<readonly IdeaOption[]>()
  /** Ids elegidos (en selección única, como mucho uno). */
  readonly selected = input.required<readonly string[]>()
  /** Varias opciones a la vez (casillas) o una sola (botones de radio). */
  readonly multiple = input(false)
  /** Tarjetas en dos columnas con descripción, o fichas compactas. */
  readonly layout = input<'cards' | 'chips'>('chips')
  readonly picked = output<string>()
  protected readonly cards = computed(() => this.layout() === 'cards')
}
