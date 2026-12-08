import { ChangeDetectionStrategy, Component } from '@angular/core'
import { Button } from '../ui/button'
import { resetConsent } from '../../hooks/useAnalyticsConsent'
import { ANALYTICS } from '../../config/site'
import { legal } from '../../content/es'

/** Permite cambiar la decisión sobre la analítica (solo si hay un proveedor configurado). */
@Component({
  selector: 'bva-consent-reset',
  imports: [Button],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (enabled) {
      <bva-button variant="secondary" (click)="reset()" className="mt-4 self-start">{{ text.notice.change }}</bva-button>
    }
  `,
})
export class ConsentReset {
  protected readonly enabled = !!ANALYTICS
  protected readonly text = legal
  protected reset() {
    resetConsent()
  }
}
