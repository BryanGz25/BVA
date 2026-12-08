import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { NgTemplateOutlet } from '@angular/common'

/**
 * Título de sección consistente: eyebrow opcional, título (h2 por defecto) y descripción.
 * `onDark` para secciones con fondo oscuro. `id` va en el título para aria-labelledby.
 */
@Component({
  selector: 'bva-section-heading',
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'hostClass()' },
  template: `
    @if (eyebrow()) {
      <p [class]="'text-[0.8rem] font-bold tracking-[0.18em] uppercase ' + (onDark() ? 'text-blue-soft' : 'text-blue-strong')">
        {{ eyebrow() }}
      </p>
    }
    <ng-template #text>{{ title() }}</ng-template>
    @if (tag() === 'h1') {
      <h1 [attr.id]="id()" [class]="titleClass()"><ng-container *ngTemplateOutlet="text" /></h1>
    } @else if (tag() === 'h3') {
      <h3 [attr.id]="id()" [class]="titleClass()"><ng-container *ngTemplateOutlet="text" /></h3>
    } @else {
      <h2 [attr.id]="id()" [class]="titleClass()"><ng-container *ngTemplateOutlet="text" /></h2>
    }
    @if (lead()) {
      <p [class]="'max-w-136 text-[1.0625rem] ' + (onDark() ? 'text-muted-on-dark' : 'text-muted')">{{ lead() }}</p>
    }
  `,
})
export class SectionHeading {
  readonly tag = input<'h1' | 'h2' | 'h3'>('h2', { alias: 'as' })
  /** Va en el título para aria-labelledby. */
  readonly id = input<string>()
  readonly eyebrow = input<string>()
  readonly title = input.required<string>()
  readonly lead = input<string>()
  /** Para secciones con fondo oscuro. */
  readonly onDark = input(false)
  readonly size = input<'xl' | 'lg'>('xl')
  readonly className = input('')
  protected readonly titleClass = computed(() => (this.size() === 'lg' ? 'text-title-lg' : 'text-title-xl'))
  protected readonly hostClass = computed(() => `flex flex-col gap-4 ${this.className()}`.trim())
}
