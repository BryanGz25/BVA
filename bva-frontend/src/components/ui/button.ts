import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { NgTemplateOutlet } from '@angular/common'
import { RouterLink } from '@angular/router'
import { splitTo } from '../../utils/routerTarget'

type Variant = 'primary' | 'glow' | 'secondary' | 'ghost'

const BASE =
  'inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-md border px-6 text-[0.975rem] font-semibold no-underline transition-[background-color,color,border-color,transform] duration-160 ease-brand active:scale-[0.97] disabled:cursor-progress disabled:opacity-70'

const VARIANTS: Record<Variant | 'secondaryOnDark', string> = {
  primary: 'border-transparent bg-accent text-accent-contrast hover:bg-accent-strong',
  // Borde brillante con el acento del cliente, para fondos oscuros.
  glow: 'border-accent bg-[rgba(var(--accent-rgb),0.08)] text-accent-soft shadow-[0_0_0_1px_rgba(var(--accent-rgb),0.25),0_0_24px_rgba(var(--accent-rgb),0.35)] hover:bg-accent hover:text-accent-contrast hover:shadow-[0_0_32px_rgba(var(--accent-rgb),0.55)]',
  // dark: solo dentro de un panel en modo oscuro (data-panel-theme), nunca en el sitio público.
  secondary:
    'border-ink bg-transparent text-ink hover:bg-ink hover:text-white dark:border-fg dark:text-fg dark:hover:bg-fg dark:hover:text-canvas',
  secondaryOnDark:
    'border-muted-on-dark bg-transparent text-white hover:border-white hover:bg-white hover:text-ink',
  ghost: 'border-transparent bg-transparent px-3 text-inherit hover:bg-[rgba(127,127,127,0.12)]',
}

/**
 * Botón accesible con los estilos de marca y área táctil mínima de 48 px.
 * Con `to` se renderiza como enlace interno; con `href`, como enlace externo; sin ninguno, como <button>.
 * `onDark` ajusta la variante secundaria sobre fondos oscuros.
 */
@Component({
  selector: 'bva-button',
  imports: [RouterLink, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <ng-template #content><ng-content /></ng-template>
    @if (target(); as t) {
      <a
        [routerLink]="t.path"
        [queryParams]="t.query"
        [fragment]="t.fragment"
        [state]="state()"
        [class]="classes()"
        [attr.data-tour]="dataTour()"
        [attr.aria-describedby]="ariaDescribedby()"
      >
        <ng-container *ngTemplateOutlet="content" />
      </a>
    } @else if (href()) {
      <a
        [href]="href()"
        target="_blank"
        rel="noopener noreferrer"
        [class]="classes()"
        [attr.data-tour]="dataTour()"
        [attr.aria-describedby]="ariaDescribedby()"
      >
        <ng-container *ngTemplateOutlet="content" />
      </a>
    } @else {
      <button
        [type]="type()"
        [disabled]="disabled()"
        [class]="classes()"
        [attr.data-tour]="dataTour()"
        [attr.aria-describedby]="ariaDescribedby()"
      >
        <ng-container *ngTemplateOutlet="content" />
      </button>
    }
  `,
})
export class Button {
  readonly to = input<string>()
  /** Estado de navegación para enlaces internos (nunca va en la URL). */
  readonly state = input<Record<string, unknown>>()
  readonly href = input<string>()
  readonly variant = input<Variant>('primary')
  /** Variante secundaria sobre fondos oscuros. */
  readonly onDark = input(false)
  readonly className = input('')
  readonly type = input<'button' | 'submit' | 'reset'>('button')
  readonly disabled = input(false)
  readonly dataTour = input<string>()
  readonly ariaDescribedby = input<string>()

  protected readonly target = computed(() => {
    const to = this.to()
    return to ? splitTo(to) : null
  })

  protected readonly classes = computed(() => {
    const variant = this.variant()
    const variantClass = this.onDark() && variant === 'secondary' ? VARIANTS.secondaryOnDark : VARIANTS[variant]
    return [BASE, variantClass, this.className()].join(' ')
  })
}
