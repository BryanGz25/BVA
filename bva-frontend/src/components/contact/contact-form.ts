import { ChangeDetectionStrategy, Component } from '@angular/core'
import { RouterLink } from '@angular/router'
import { Button } from '../ui/button'
import { TextInput } from '../ui/text-input'
import { TextArea } from '../ui/text-area'
import { Checkbox } from '../ui/checkbox'
import { StatusMessage } from '../ui/status-message'
import { ContactSuccess } from './contact-success'
import { PurchaseNotice } from './purchase-notice'
import { useContactForm } from '../../hooks/useContactForm'
import { isPurchase } from '../../services/contactService'
import { PATHS } from '../../routing/paths'
import { SITE } from '../../config/site'
import { contact } from '../../content/es'

/**
 * Formulario de contacto. Si la persona viene de armar una página, es una solicitud de
 * contratación: muestra qué está pidiendo y exige aceptar los términos. La lógica vive en
 * useContactForm; aquí solo se muestra.
 */
@Component({
  selector: 'bva-contact-form',
  imports: [RouterLink, Button, TextInput, TextArea, Checkbox, StatusMessage, ContactSuccess, PurchaseNotice],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (form.status() === 'sent' && form.result(); as result) {
      <bva-contact-success [trackingCode]="result.trackingCode" [email]="result.email" (another)="form.restart()" />
    } @else {
      <form
        class="relative flex flex-col gap-6 rounded-lg bg-white p-[clamp(1.5rem,4vw,3rem)] text-ink"
        (submit)="form.submit($event)"
        novalidate
      >
        @if (form.offering; as offering) {
          <bva-purchase-notice [offering]="offering" />
        }
        <div class="grid grid-cols-2 gap-4 max-[560px]:grid-cols-1">
          <bva-text-input id="contacto-name" name="name" [label]="text.name" autocomplete="name" [value]="form.values().name" (valueChange)="form.change('name', $event)" [error]="form.errors().name" [required]="true" />
          <bva-text-input id="contacto-email" name="email" type="email" [label]="text.email" autocomplete="email" [value]="form.values().email" (valueChange)="form.change('email', $event)" [error]="form.errors().email" [required]="true" />
        </div>

        <div class="grid grid-cols-2 gap-4 max-[560px]:grid-cols-1">
          <bva-text-input id="contacto-whatsapp" name="whatsapp" type="tel" inputmode="tel" [label]="text.whatsapp" autocomplete="tel" [value]="form.values().whatsapp" (valueChange)="form.change('whatsapp', $event)" [error]="form.errors().whatsapp" />
          <bva-text-input id="contacto-business" name="business" [label]="text.business" [value]="form.values().business" (valueChange)="form.change('business', $event)" />
        </div>

        <bva-text-area id="contacto-message" name="message" [label]="text.message" [value]="form.values().message" (valueChange)="form.change('message', $event)" [error]="form.errors().message" [required]="true" />

        <!-- Campo trampa para bots: las personas no lo ven ni lo pueden enfocar. -->
        <div class="absolute left-[-9999px] h-px w-px overflow-hidden" aria-hidden="true">
          <label for="contacto-website">{{ text.honeypot }}</label>
          <input id="contacto-website" name="website" tabindex="-1" autocomplete="off" [value]="form.values().website" (input)="form.change('website', $any($event.target).value)" />
        </div>

        <bva-checkbox id="contacto-consent" name="consent" [label]="text.consent" [help]="text.purpose" [error]="form.errors().consent" [checked]="form.values().consent" (checkedChange)="form.change('consent', $event)">
          <a [routerLink]="privacy" class="text-blue-strong underline-offset-[3px]">{{ text.privacyLink }}</a>
        </bva-checkbox>

        @if (purchase) {
          <bva-checkbox id="contacto-terms" name="termsAccepted" [label]="text.terms" [help]="text.termsHelp" [error]="form.errors().terms" [checked]="form.values().termsAccepted" (checkedChange)="form.change('termsAccepted', $event)">
            <a [routerLink]="terms" target="_blank" class="text-blue-strong underline-offset-[3px]">{{ text.termsLink }}</a>
          </bva-checkbox>
        }

        <div class="flex flex-wrap items-center gap-4">
          <bva-button type="submit" [disabled]="form.status() === 'sending'">{{ submitLabel() }}</bva-button>
          <bva-status-message [tone]="form.status() === 'error' ? 'error' : 'neutral'">
            {{ form.status() === 'error' ? text.error + ' ' + text.errorEmail(email) : '' }}
          </bva-status-message>
        </div>
      </form>
    }
    <div class="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/20 bg-white/10 p-4 text-white backdrop-blur-sm">
      <div class="flex flex-col gap-0.5">
        <span class="font-semibold">{{ text.trackTitle }}</span>
        <span class="text-[0.85rem] text-white/80">{{ text.trackText }}</span>
      </div>
      <bva-button [to]="tracking" variant="secondary" [onDark]="true">{{ text.track }}</bva-button>
    </div>
  `,
})
export class ContactForm {
  protected readonly text = contact.form
  protected readonly form = useContactForm()
  protected readonly privacy = PATHS.privacy
  protected readonly terms = PATHS.terms
  protected readonly tracking = PATHS.tracking
  protected readonly email = SITE.email
  protected readonly purchase = isPurchase(this.form.offering)

  protected submitLabel() {
    if (this.form.status() === 'sending') return this.text.sending
    const offering = this.form.offering
    return offering === 'custom' ? this.text.submitIdea : offering ? this.text.submitPurchase : this.text.submit
  }
}
