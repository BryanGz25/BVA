import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core'
import { Garland } from './garland'
import { SEASON_STYLES, type Tone } from '../../config/seasonalDecor'
import { DECOR_MODES, resolveDecor, type DecorMode } from '../../utils/seasons'
import { decor as text } from '../../content/es'

/** Muestra de color con brillo y sombra, como se ve el adorno. */
const swatch = (t: Tone) => `radial-gradient(circle at 35% 30%, ${t.light}, ${t.main} 55%, ${t.dark})`

/**
 * Elegir la decoración de temporada: tarjetas con el nombre, las fechas y una muestra. Debajo, una
 * vista previa de cómo se vería hoy (con «Según el calendario», la de la fecha actual o ninguna).
 */
@Component({
  selector: 'bva-decor-picker',
  imports: [Garland],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <fieldset class="m-0 grid gap-4 border-0 p-0">
      <legend class="sr-only">{{ text.legend }}</legend>
      <div class="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        @for (m of options; track m.mode) {
          <label
            [class]="
              'flex cursor-pointer flex-col gap-1 rounded-lg border p-3 text-sm transition-colors has-focus-visible:outline-2 has-focus-visible:outline-blue ' +
              (value() === m.mode ? 'border-blue bg-blue/8' : 'border-edge hover:bg-subtle')
            "
          >
            <span class="flex items-center gap-2 font-semibold">
              <input type="radio" [name]="name()" [value]="m.mode" [checked]="value() === m.mode" (change)="changed.emit(m.mode)" class="size-4 accent-blue" />
              {{ m.label }}
            </span>
            <span class="text-xs text-dim">{{ m.hint }}</span>
            @if (m.swatches.length) {
              <span aria-hidden="true" class="flex gap-1 pt-1">
                @for (s of m.swatches; track $index) {
                  <span class="size-3 rounded-full border border-edge" [style.background]="s"></span>
                }
              </span>
            }
          </label>
        }
      </div>
      <div class="grid gap-1">
        <p class="m-0 text-xs font-semibold text-dim">{{ text.previewTitle }}</p>
        <div class="overflow-hidden rounded-lg border border-edge bg-linear-to-b from-[#0A0A0B] to-[#15151A] pb-3">
          @if (preview(); as style) {
            <bva-garland [decor]="style" />
          } @else {
            <p class="m-0 p-3 text-sm text-zinc-400">{{ text.previewNone }}</p>
          }
        </div>
      </div>
    </fieldset>
  `,
})
export class DecorPicker {
  readonly value = input.required<DecorMode>()
  /** Nombre del grupo de opciones (único en la página). */
  readonly name = input.required<string>()
  readonly changed = output<DecorMode>()
  protected readonly text = text
  protected readonly options = DECOR_MODES.map((mode) => ({
    mode,
    label: text.modes[mode],
    hint: text.hints[mode],
    swatches: mode === 'off' || mode === 'auto' ? [] : SEASON_STYLES[mode].tones.map(swatch),
  }))
  protected readonly preview = computed(() => {
    const season = resolveDecor(this.value())
    return season ? SEASON_STYLES[season] : null
  })
}
