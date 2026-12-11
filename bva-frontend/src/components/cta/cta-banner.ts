import { ChangeDetectionStrategy, Component } from '@angular/core'
import { RouterLink } from '@angular/router'
import { Button } from '../ui/button'
import { BookingButton } from '../contact/booking-button'
import { VideoBackdrop } from '../ui/video-backdrop'
import { VIDEOS } from '../../config/videos'
import { PATHS } from '../../routing/paths'
import { cta } from '../../content/es'

/** Banda de cierre con llamado a la acción, para las páginas internas. */
@Component({
  selector: 'bva-cta-banner',
  imports: [RouterLink, Button, BookingButton, VideoBackdrop],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <section
      class="relative overflow-hidden border-t border-line-dark bg-ink bg-[radial-gradient(ellipse_at_80%_50%,rgba(var(--accent-rgb),0.22),transparent_60%)] py-32 text-white"
      aria-labelledby="cta-title"
    >
      <bva-video-backdrop [video]="videos.cta" veil="center" />
      <div class="page-container relative z-1 flex flex-wrap items-center justify-between gap-6">
        <div>
          <h2 id="cta-title" class="text-[clamp(1.75rem,3.2vw,2.5rem)]">{{ text.title }}</h2>
          <p class="mt-2 max-w-136 text-muted-on-dark">{{ text.lead }}</p>
          <p class="mt-4 text-[0.9rem] text-muted-on-dark">
            {{ text.trackQuestion }}
            <a [routerLink]="tracking" class="font-semibold text-white underline underline-offset-[3px] hover:text-blue-soft">{{ text.track }}</a>
          </p>
        </div>
        <div class="flex flex-wrap gap-3">
          <bva-button [to]="contact">{{ text.button }}</bva-button>
          <bva-booking-button [onDark]="true" />
        </div>
      </div>
    </section>
  `,
})
export class CtaBanner {
  protected readonly text = cta
  protected readonly videos = VIDEOS
  protected readonly contact = PATHS.contact
  protected readonly tracking = PATHS.tracking
}
