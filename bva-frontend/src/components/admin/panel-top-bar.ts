import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { AdminThemeSwitch } from './admin-theme-switch'

/**
 * Barra superior de los paneles: queda fija bajo el encabezado del sitio al desplazarse, con el
 * nombre, quién inició sesión, el modo claro u oscuro y "Cerrar sesión" siempre a mano.
 * Ranura `[leading]`: marca a la izquierda del título (p. ej. la inicial de la empresa).
 */
@Component({
  selector: 'bva-panel-top-bar',
  imports: [AdminThemeSwitch],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class:
      'sticky top-header z-30 -mx-gutter flex h-panelbar items-center justify-between gap-4 border-b border-edge bg-canvas/90 px-gutter backdrop-blur-md transition-colors duration-300',
  },
  template: `
    <div class="flex min-w-0 items-center gap-3 sm:gap-4">
      <ng-content select="[leading]" />
      <div class="min-w-0">
        <h1 [id]="titleId()" class="font-display text-xl leading-tight font-semibold wrap-break-word sm:text-2xl lg:text-3xl">{{ title() }}</h1>
        <p class="mt-0.5 truncate text-xs text-dim sm:text-sm">{{ subtitle() }}</p>
      </div>
    </div>
    <!-- Ranura [center]: búsqueda general del panel de BVA. -->
    <div class="hidden min-w-0 flex-1 justify-center empty:hidden md:flex"><ng-content select="[center]" /></div>
    <div class="flex shrink-0 items-center gap-3">
      <bva-admin-theme-switch [isDark]="isDark()" (toggled)="themeToggled.emit()" />
      @if (showLogout()) {
        <button
          type="button"
          (click)="logout.emit()"
          class="min-h-9 cursor-pointer rounded-md border border-edge bg-surface px-3 text-sm font-semibold transition-colors hover:bg-subtle"
        >{{ logoutLabel() }}</button>
      }
    </div>
  `,
})
export class PanelTopBar {
  readonly title = input.required<string>()
  readonly titleId = input.required<string>()
  readonly subtitle = input.required<string>()
  readonly isDark = input.required<boolean>()
  readonly logoutLabel = input.required<string>()
  /** Sin logout no se muestra el botón (p. ej. en la demostración sin servidor). */
  readonly showLogout = input(true)
  readonly themeToggled = output<void>()
  readonly logout = output<void>()
}
