import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { NgTemplateOutlet } from '@angular/common'
import { blankPreview, wizard } from '../../content/es'

/**
 * Zona de la página de ejemplo. La que se está editando lleva un marco azul y la etiqueta
 * "Está editando: …". Las demás muestran un botón "Editar …" (al pasar el ratón, o siempre en
 * pantallas táctiles) que lleva al paso del asistente que las cambia. Sin `editable` la zona es
 * de solo lectura (por ejemplo, en el panel de administración).
 */
@Component({
  selector: 'bva-preview-zone',
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <ng-template #body>
      <ng-content />
      <span
        aria-hidden="true"
        [class]="'pointer-events-none absolute inset-1 z-20 rounded-md outline-2 outline-dashed outline-blue transition-opacity duration-520 ease-brand ' + (active() ? 'opacity-100' : 'opacity-0 ' + (editable() ? 'group-hover:opacity-40' : ''))"
      ></span>
      @if (active()) {
        <!-- Va sobre el borde inferior (como una leyenda) para no tapar el contenido de la zona. -->
        <span class="pointer-events-none absolute bottom-1 left-3 z-20 translate-y-1/2 animate-[rise_420ms_var(--ease-brand)_both] rounded-full bg-blue px-2.5 py-1 text-[0.65rem] font-bold tracking-[0.08em] text-white uppercase shadow-md">
          {{ guide.editing }}: {{ label() }}
        </span>
      } @else if (editable()) {
        <button
          type="button"
          (click)="edit.emit()"
          class="absolute top-2 right-2 z-20 cursor-pointer rounded-full bg-white px-3 py-1.5 text-[0.7rem] font-bold text-ink opacity-0 shadow-md transition-opacity duration-200 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-90"
        >
          <span aria-hidden="true">✎ </span>{{ editText() }}
        </button>
      }
    </ng-template>
    @switch (tag()) {
      @case ('header') {
        <header [attr.data-zone]="zone()" class="group relative"><ng-container *ngTemplateOutlet="body" /></header>
      }
      @case ('footer') {
        <footer [attr.data-zone]="zone()" class="group relative"><ng-container *ngTemplateOutlet="body" /></footer>
      }
      @default {
        <section [attr.data-zone]="zone()" class="group relative"><ng-container *ngTemplateOutlet="body" /></section>
      }
    }
  `,
})
export class PreviewZone {
  readonly zone = input.required<string>()
  readonly active = input(false)
  /** Nombre del paso que edita esta zona (aparece en la etiqueta). */
  readonly label = input('')
  /** Lo que se edita en esta zona ("la portada"), para el botón "Editar …". */
  readonly editName = input('')
  readonly editable = input(false)
  readonly tag = input<'header' | 'section' | 'footer'>('section', { alias: 'as' })
  readonly edit = output<void>()
  protected readonly guide = blankPreview.guide
  protected editText() {
    return wizard.edit(this.editName())
  }
}
