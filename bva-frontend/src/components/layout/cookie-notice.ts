import { ChangeDetectionStrategy, Component } from '@angular/core'
import { RouterLink } from '@angular/router'
import { ConsentBanner } from './consent-banner'
import { useCookieNotice } from '../../hooks/useCookieNotice'
import { ANALYTICS } from '../../config/site'
import { PATHS } from '../../routing/paths'
import { NOTICE_BOX, NOTICE_LINK } from './notice-classes'
import { legal } from '../../content/es'

/**
 * Aviso informativo: sin analítica el sitio solo usa almacenamiento necesario, así que se informa
 * una vez. Va a la derecha, encima del botón de WhatsApp, para no tapar los asistentes.
 * Con analítica configurada se pide consentimiento; sin ella, solo se informa.
 */
@Component({
  selector: 'bva-cookie-notice',
  imports: [RouterLink, ConsentBanner],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (analytics) {
      <bva-consent-banner />
    } @else if (notice.visible()) {
      <section [attr.aria-label]="text.label" [class]="box">
        <p>{{ text.text }}</p>
        <div class="flex flex-wrap items-center gap-3">
          <button
            type="button"
            (click)="notice.dismiss()"
            class="inline-flex min-h-9 cursor-pointer items-center rounded-md bg-blue px-3.5 font-semibold text-white hover:bg-blue-strong"
          >
            {{ text.ok }}
          </button>
          <a [routerLink]="cookies" (click)="notice.dismiss()" [class]="link">{{ text.more }}</a>
        </div>
      </section>
    }
  `,
})
export class CookieNotice {
  protected readonly analytics = ANALYTICS
  protected readonly text = legal.notice
  protected readonly box = NOTICE_BOX
  protected readonly link = NOTICE_LINK
  protected readonly cookies = PATHS.cookies
  protected readonly notice = useCookieNotice()
}
