import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { SectionHeading } from '../ui/section-heading'
import { AuthBackdrop } from './auth-backdrop'
import { AuthTabs, type AuthTab } from './auth-tabs'

/**
 * Disposición común de las páginas de cuenta: fondo con aurora, título y tarjeta en vivo, y el formulario.
 * Ranuras: `[notice]` (aviso bajo el título) y `[preview]` (tarjeta en vivo, ingreso y registro).
 */
@Component({
  selector: 'bva-auth-shell',
  imports: [SectionHeading, AuthBackdrop, AuthTabs],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents', '[attr.id]': 'null' },
  template: `
    <section
      class="relative isolate min-h-svh overflow-hidden bg-ink pt-[calc(var(--spacing-header)+3.5rem)] pb-20 text-white max-[960px]:pt-[calc(var(--spacing-header)+2rem)]"
      [attr.aria-labelledby]="id()"
    >
      <bva-auth-backdrop />
      <div class="page-container grid grid-cols-[minmax(0,1fr)_minmax(0,28rem)] items-start gap-x-16 gap-y-8 max-[960px]:grid-cols-1">
        <div class="flex max-w-136 flex-col gap-8 max-[960px]:gap-5">
          <bva-section-heading as="h1" [id]="id()" [eyebrow]="eyebrow()" [title]="title()" [lead]="lead()" [onDark]="true" />
          <ng-content select="[notice]" />
          <ng-content select="[preview]" />
        </div>
        <div class="flex flex-col gap-6 rounded-[28px] bg-white p-[clamp(1.5rem,4vw,2.5rem)] text-ink shadow-[0_40px_120px_-50px_rgba(0,0,0,0.9)] animate-rise">
          @if (tab(); as active) {
            <bva-auth-tabs [active]="active" />
          }
          <ng-content />
        </div>
      </div>
    </section>
  `,
})
export class AuthShell {
  readonly id = input.required<string>()
  readonly eyebrow = input.required<string>()
  readonly title = input.required<string>()
  readonly lead = input.required<string>()
  /** Muestra las pestañas «Ingresar / Crear cuenta» arriba del formulario. */
  readonly tab = input<AuthTab>()
}
