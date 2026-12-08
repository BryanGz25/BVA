import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { imageUpload } from '../../content/es'
import type { LocalImage } from '../../hooks/useLocalImage'

/** Botón para elegir una imagen local, con su vista previa, opción de quitarla y aviso de errores. */
@Component({
  selector: 'bva-image-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-3' },
  template: `
    <span class="text-[0.9rem] font-semibold">{{ label() }}</span>
    <div class="flex flex-wrap items-center gap-4">
      <ng-content />
      <label
        class="inline-flex min-h-11 cursor-pointer items-center rounded-md border border-ink px-4 text-[0.9rem] font-semibold transition-colors duration-160 ease-brand hover:bg-ink hover:text-white has-focus-visible:outline-2 has-focus-visible:outline-blue has-focus-visible:outline-offset-2"
      >
        {{ image().url() ? replaceLabel() : uploadLabel() }}
        <input type="file" accept="image/*" (change)="image().onFile($event)" class="sr-only" />
      </label>
      @if (image().url()) {
        <button
          type="button"
          (click)="image().remove()"
          class="cursor-pointer text-[0.9rem] font-semibold text-muted underline underline-offset-4 hover:text-ink"
        >
          {{ removeLabel() }}
        </button>
      }
    </div>
    <p
      [class]="'text-[0.8rem] ' + (image().error() ? 'text-error' : 'text-muted')"
      [attr.role]="image().error() ? 'alert' : null"
    >
      {{ image().error() ?? help }}
    </p>
  `,
})
export class ImagePicker {
  readonly image = input.required<LocalImage>()
  readonly label = input.required<string>()
  readonly uploadLabel = input.required<string>()
  readonly replaceLabel = input.required<string>()
  readonly removeLabel = input.required<string>()
  protected readonly help = imageUpload.help
}
