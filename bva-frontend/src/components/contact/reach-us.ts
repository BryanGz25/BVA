import { ChangeDetectionStrategy, Component } from '@angular/core'
import { RouterLink } from '@angular/router'
import { SectionHeading } from '../ui/section-heading'
import { WhatsappIcon } from '../ui/whatsapp-icon'
import { PATHS } from '../../routing/paths'
import { BookingButton } from './booking-button'
import { SITE, hasWhatsapp, whatsappLabel, whatsappUrl } from '../../config/site'
import { reachUs } from '../../content/es'

const CARD = 'flex min-w-0 flex-col gap-2 rounded-lg border border-line-dark bg-[rgba(255,255,255,0.03)] p-6'
const LINK = 'mt-auto inline-flex min-h-10 max-w-full items-center font-semibold wrap-anywhere text-blue-soft underline-offset-4 hover:underline'

/**
 * «Estamos para servirle»: todas las formas de hablar con BVA en un solo lugar (WhatsApp,
 * formulario, correo y seguimiento), para que nadie se quede con dudas sin saber a quién preguntar.
 */
@Component({
  selector: 'bva-reach-us',
  imports: [RouterLink, SectionHeading, WhatsappIcon, BookingButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <section class="bg-ink py-24 text-white max-[860px]:py-16" aria-labelledby="contactenos-title">
      <div class="page-container flex flex-col gap-10">
        <bva-section-heading id="contactenos-title" [eyebrow]="text.eyebrow" [title]="text.title" [lead]="text.lead" [onDark]="true" />
        <ul [class]="'m-0 grid list-none gap-grid p-0 max-[1100px]:grid-cols-2 max-[560px]:grid-cols-1 ' + (hasWhatsapp ? 'grid-cols-4' : 'grid-cols-3')">
          @if (hasWhatsapp) {
            <li [class]="card + ' border-[#25D366]/50'">
              <span aria-hidden="true" class="grid size-10 place-items-center rounded-full bg-[#25D366] text-white"><bva-whatsapp-icon className="size-6" /></span>
              <h3 class="text-[1.1rem]">{{ text.whatsapp.title }}</h3>
              <p class="text-[0.9rem] text-muted-on-dark">{{ text.whatsapp.text }}</p>
              <a [href]="whatsapp" target="_blank" rel="noopener noreferrer" [class]="link">{{ text.whatsapp.cta }} · {{ whatsappText }}</a>
            </li>
          }
          <li [class]="card">
            <span aria-hidden="true" class="grid size-10 place-items-center rounded-full bg-blue text-white">✎</span>
            <h3 class="text-[1.1rem]">{{ text.form.title }}</h3>
            <p class="text-[0.9rem] text-muted-on-dark">{{ text.form.text }}</p>
            <a [routerLink]="contact" [class]="link">{{ text.form.cta }} →</a>
          </li>
          <li [class]="card">
            <span aria-hidden="true" class="grid size-10 place-items-center rounded-full bg-white text-ink">@</span>
            <h3 class="text-[1.1rem]">{{ text.email.title }}</h3>
            <p class="text-[0.9rem] text-muted-on-dark">{{ text.email.text }}</p>
            <a [href]="'mailto:' + site.email" [class]="link">{{ site.email }}</a>
          </li>
          <li [class]="card">
            <span aria-hidden="true" class="grid size-10 place-items-center rounded-full border border-muted-on-dark">#</span>
            <h3 class="text-[1.1rem]">{{ text.tracking.title }}</h3>
            <p class="text-[0.9rem] text-muted-on-dark">{{ text.tracking.text }}</p>
            <a [routerLink]="tracking" [class]="link">{{ text.tracking.cta }} →</a>
          </li>
        </ul>
        <bva-booking-button [onDark]="true" className="self-start" />
      </div>
    </section>
  `,
})
export class ReachUs {
  protected readonly text = reachUs
  protected readonly site = SITE
  protected readonly card = CARD
  protected readonly link = LINK
  protected readonly contact = PATHS.contact
  protected readonly tracking = PATHS.tracking
  protected readonly hasWhatsapp = hasWhatsapp
  protected readonly whatsapp = hasWhatsapp ? whatsappUrl(reachUs.whatsappMessage) : ''
  protected readonly whatsappText = hasWhatsapp ? whatsappLabel() : ''
}
