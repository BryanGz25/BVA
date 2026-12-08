import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'

export type ChipOption = { value: string; label: string; color?: string }

/**
 * Grupo de opciones como pastillas (radio). Las flechas mueven entre opciones como en un radio
 * nativo porque cada pastilla es un <input type="radio"> real, solo que con otra apariencia.
 */
@Component({
  selector: 'bva-choice-chips',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <fieldset class="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
      <legend class="mb-2 text-[0.9rem] font-semibold">{{ label() }}</legend>
      <div class="flex flex-wrap gap-2">
        @for (option of options(); track option.value) {
          <label
            class="relative inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-line px-4 text-[0.875rem] font-semibold text-ink transition-[background-color,border-color,color] duration-160 hover:border-ink has-checked:border-ink has-checked:bg-ink has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-blue"
          >
            <input
              type="radio"
              [name]="label()"
              [value]="option.value"
              [checked]="value() === option.value"
              (change)="changed.emit(option.value)"
              class="sr-only"
            />
            @if (option.color) {
              <span aria-hidden="true" class="size-2.5 rounded-full" [style.background]="option.color"></span>
            }
            {{ option.label }}
          </label>
        }
      </div>
    </fieldset>
  `,
})
export class ChoiceChips {
  readonly label = input.required<string>()
  readonly value = input.required<string>()
  readonly options = input.required<readonly ChipOption[]>()
  readonly changed = output<string>()
}
