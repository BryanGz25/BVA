import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core'

/**
 * Casilla con etiqueta, texto de ayuda y error. El contenido proyectado va después de la etiqueta
 * (p. ej. un enlace a la política de privacidad).
 */
@Component({
  selector: 'bva-checkbox',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid grid-cols-[24px_minmax(0,1fr)] gap-3 text-[0.925rem]', '[attr.id]': 'null' },
  template: `
    <input
      [id]="id()"
      [name]="name()"
      type="checkbox"
      [checked]="checked()"
      [attr.aria-invalid]="error() ? true : null"
      [attr.aria-describedby]="describedBy()"
      class="mt-0.5 size-5 accent-blue"
      (change)="checked.set($any($event.target).checked)"
    />
    <div>
      <label [attr.for]="id()">{{ label() }}</label> <ng-content />
      @if (help()) {
        <p [id]="id() + '-help'" class="mt-1 text-[0.85rem] text-muted">{{ help() }}</p>
      }
      @if (error()) {
        <p [id]="id() + '-error'" class="text-[0.875rem] text-error">{{ error() }}</p>
      }
    </div>
  `,
})
export class Checkbox {
  readonly id = input.required<string>()
  readonly name = input.required<string>()
  readonly label = input.required<string>()
  readonly help = input<string>()
  readonly error = input<string>()
  readonly checked = model(false)
  protected readonly describedBy = computed(
    () =>
      [this.help() ? `${this.id()}-help` : null, this.error() ? `${this.id()}-error` : null]
        .filter(Boolean)
        .join(' ') || null,
  )
}
