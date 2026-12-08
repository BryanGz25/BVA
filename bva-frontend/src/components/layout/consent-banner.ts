import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { RouterLink } from '@angular/router'
import { useAnalyticsConsent } from '../../hooks/useAnalyticsConsent'
import { PATHS } from '../../routing/paths'
import { NOTICE_BOX, NOTICE_LINK } from './notice-classes'
import { legal } from '../../content/es'
import type { AnalyticsConfig } from '../../services/analyticsService'

const BUTTON = 'inline-flex min-h-9 cursor-pointer items-center rounded-md px-3.5 font-semibold'

/**
 * Pide permiso para la analítica. Solo aparece si hay un proveedor configurado y la persona no ha
 * decidido; aceptar y rechazar tienen el mismo peso.
 */
@Component({
  selector: 'bva-consent-banner',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (consent.asking()) {
      <section [attr.aria-label]="notice.label" [class]="box">
        <p>{{ notice.consentText }}</p>
        <div class="flex flex-wrap items-center gap-3">
          <button type="button" (click)="consent.accept()" [class]="button + ' bg-blue text-white hover:bg-blue-strong'">
            {{ notice.accept }}
          </button>
          <button type="button" (click)="consent.reject()" [class]="button + ' border border-muted-on-dark text-white hover:border-white'">
            {{ notice.reject }}
          </button>
          <a [routerLink]="cookies" [class]="link">{{ notice.more }}</a>
        </div>
      </section>
    }
  `,
})
export class ConsentBanner {
  readonly config = input<AnalyticsConfig | null | undefined>()
  protected readonly notice = legal.notice
  protected readonly box = NOTICE_BOX
  protected readonly link = NOTICE_LINK
  protected readonly button = BUTTON
  protected readonly cookies = PATHS.cookies
  protected readonly consent = useAnalyticsConsent(() => this.config())
}
