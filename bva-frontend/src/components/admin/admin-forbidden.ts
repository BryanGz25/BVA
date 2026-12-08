import { ChangeDetectionStrategy, Component } from '@angular/core'
import { Button } from '../ui/button'
import { PATHS } from '../../routing/paths'
import { adminLive } from '../../content/es'

/** Una sesión de empresa entró a /admin: se explica y se ofrece volver a su panel. */
@Component({
  selector: 'bva-admin-forbidden',
  imports: [Button],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <section class="bg-ink pt-[calc(var(--spacing-header)+2.5rem)] pb-20 text-white" aria-labelledby="forbidden-title">
      <div class="page-container flex max-w-xl flex-col items-start gap-4">
        <h1 id="forbidden-title" class="font-display text-3xl font-semibold">{{ text.title }}</h1>
        <p class="text-muted-on-dark">{{ text.text }}</p>
        <div class="flex flex-wrap gap-3">
          <bva-button [to]="paths.panel">{{ text.toPanel }}</bva-button>
          <bva-button [to]="paths.login" variant="secondary" [onDark]="true">{{ text.other }}</bva-button>
        </div>
      </div>
    </section>
  `,
})
export class AdminForbidden {
  protected readonly text = adminLive.forbidden
  protected readonly paths = PATHS
}
