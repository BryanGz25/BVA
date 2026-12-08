import { ChangeDetectionStrategy, Component } from '@angular/core'

/** Fondo de las páginas de acceso: dos luces azules que se mueven despacio y una trama de puntos. */
@Component({
  selector: 'bva-auth-backdrop',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', class: 'pointer-events-none absolute inset-0 -z-10 overflow-hidden' },
  template: `
    <div class="absolute -top-48 -left-40 size-168 rounded-full bg-[radial-gradient(circle,rgba(47,91,255,0.42),transparent_62%)] blur-3xl animate-aurora"></div>
    <div class="absolute -right-48 -bottom-56 size-144 rounded-full bg-[radial-gradient(circle,rgba(122,149,255,0.28),transparent_62%)] blur-3xl animate-aurora [animation-delay:-9s]"></div>
    <div class="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.09)_1px,transparent_1px)] bg-size-[22px_22px] mask-[radial-gradient(ellipse_at_30%_40%,#000_20%,transparent_70%)]"></div>
  `,
})
export class AuthBackdrop {}
