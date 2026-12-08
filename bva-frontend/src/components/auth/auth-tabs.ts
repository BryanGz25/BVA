import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { RouterLink } from '@angular/router'
import { PATHS } from '../../routing/paths'
import { login } from '../../content/es'

export type AuthTab = 'login' | 'register'

const text = login.tabs

/**
 * Pestañas «Ingresar / Crear cuenta». Cada una es su propia página; la pastilla negra entra
 * deslizándose desde la pestaña anterior (`starting:`), así el cambio se siente continuo.
 */
@Component({
  selector: 'bva-auth-tabs',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <nav [attr.aria-label]="text.nav" class="relative grid grid-cols-2 rounded-full bg-mist p-1">
      <span
        aria-hidden="true"
        [class]="'absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-ink shadow-[0_6px_18px_-6px_rgba(10,10,11,0.5)] transition-transform duration-520 ease-brand ' + pill()"
      ></span>
      @for (tab of tabs; track tab.id) {
        <a
          [routerLink]="tab.to"
          [attr.aria-current]="tab.id === active() ? 'page' : null"
          [class]="'relative z-10 grid min-h-11 place-items-center rounded-full text-[0.9rem] font-semibold transition-colors duration-520 ' + (tab.id === active() ? 'text-white' : 'text-muted hover:text-ink')"
        >{{ tab.label }}</a>
      }
    </nav>
  `,
})
export class AuthTabs {
  readonly active = input.required<AuthTab>()
  protected readonly text = text
  protected readonly tabs: readonly { id: AuthTab; to: string; label: string }[] = [
    { id: 'login', to: PATHS.login, label: text.login },
    { id: 'register', to: PATHS.register, label: text.register },
  ]
  protected readonly pill = computed(() =>
    this.active() === 'register' ? 'translate-x-full starting:translate-x-0' : 'translate-x-0 starting:translate-x-full',
  )
}
