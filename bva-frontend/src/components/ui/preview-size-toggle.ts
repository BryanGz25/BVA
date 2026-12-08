import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { wizard } from '../../content/es'

/** Botón de la vista previa en celular: amplía la página o la reduce para dejar lugar al asistente. */
@Component({
  selector: 'bva-preview-size-toggle',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <button
      type="button"
      (click)="toggled.emit()"
      [attr.aria-pressed]="large()"
      class="hidden min-h-8 shrink-0 cursor-pointer items-center gap-1 rounded-full bg-white px-3 text-[0.75rem] font-semibold text-ink shadow-sm max-[1023px]:inline-flex"
    >
      <span aria-hidden="true">{{ large() ? '▴' : '▾' }}</span>
      {{ large() ? text.previewSmaller : text.previewBigger }}
    </button>
  `,
})
export class PreviewSizeToggle {
  readonly large = input.required<boolean>()
  readonly toggled = output<void>()
  protected readonly text = wizard
}
