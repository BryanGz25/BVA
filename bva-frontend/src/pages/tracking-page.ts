import { ChangeDetectionStrategy, Component } from '@angular/core'
import { PageHero } from '../components/layout/page-hero'
import { Button } from '../components/ui/button'
import { TextInput } from '../components/ui/text-input'
import { StatusMessage } from '../components/ui/status-message'
import { JourneySteps } from '../components/ui/journey-steps'
import { TrackingResult } from '../components/tracking/tracking-result'
import { TrackingThread } from '../components/tracking/tracking-thread'
import { usePageMeta } from '../hooks/usePageMeta'
import { useTracking } from '../hooks/useTracking'
import { SITE, hasWhatsapp, whatsappUrl } from '../config/site'
import { layout, pages, tracking } from '../content/es'

/** /seguimiento: la persona consulta en qué va su solicitud con su código y su correo, y escribe sobre ella. */
@Component({
  selector: 'bva-tracking-page',
  imports: [PageHero, Button, TextInput, StatusMessage, JourneySteps, TrackingResult, TrackingThread],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <bva-page-hero [compact]="true" [eyebrow]="text.eyebrow" [title]="pages.tracking.title" [lead]="text.lead" />
    <div class="bg-mist shadow-[0_0_0_100vmax_var(--color-mist)] [clip-path:inset(0_-100vmax)]">
      <div class="page-container grid grid-cols-[minmax(0,420px)_minmax(0,1fr)] items-start gap-8 pt-12 pb-32 max-[900px]:grid-cols-1">
        <form (submit)="t.submit($event)" novalidate class="flex flex-col gap-5 rounded-lg border border-line bg-white p-6">
          <bva-text-input
            id="seguimiento-code"
            name="code"
            [label]="text.code"
            [placeholder]="text.codePlaceholder"
            autocomplete="off"
            autocapitalize="characters"
            [spellcheck]="false"
            [(value)]="t.code"
            [required]="true"
          />
          <p class="-mt-3 text-[0.8rem] text-muted">{{ text.codeHelp }}</p>
          <bva-text-input id="seguimiento-email" name="email" type="email" [label]="text.email" autocomplete="email" [(value)]="t.email" [required]="true" />
          <bva-button type="submit" [disabled]="t.status() === 'searching'" className="w-full">
            {{ t.status() === 'searching' ? text.searching : text.submit }}
          </bva-button>
          <bva-status-message [tone]="t.status() === 'error' || t.status() === 'notFound' ? 'error' : 'neutral'">{{ t.message() }}</bva-status-message>
          <p class="text-[0.85rem] text-muted">
            {{ hasWhatsapp ? text.help : text.helpEmail }}
            @if (hasWhatsapp) {
              <a [href]="whatsapp" target="_blank" rel="noopener noreferrer" class="font-semibold text-blue-strong">{{ layout.whatsapp }}</a> ·
            }
            <a [href]="'mailto:' + site.email" class="font-semibold wrap-anywhere text-blue-strong">{{ site.email }}</a>
          </p>
        </form>

        @if (t.result(); as result) {
          @defer (on immediate) {
            <div class="flex flex-col gap-6">
              <bva-tracking-result [request]="result" />
              <bva-tracking-thread
                [request]="result"
                [(reply)]="t.reply"
                [sending]="t.replyStatus() === 'sending'"
                [failed]="t.replyStatus() === 'error'"
                [feedback]="t.replyMessage()"
                (send)="t.sendReply($event)"
              />
            </div>
          } @placeholder { <div class="skeleton h-64 rounded-lg"></div> }
        } @else {
          <div class="rounded-lg border border-line bg-white p-6"><bva-journey-steps /></div>
        }
      </div>
    </div>
  `,
})
export class TrackingPage {
  protected readonly t = useTracking()
  protected readonly text = tracking
  protected readonly pages = pages
  protected readonly layout = layout
  protected readonly site = SITE
  protected readonly hasWhatsapp = hasWhatsapp
  protected readonly whatsapp = whatsappUrl(tracking.whatsappMessage)
  constructor() {
    usePageMeta({ title: pages.tracking.title, description: pages.tracking.description, noindex: true })
  }
}
