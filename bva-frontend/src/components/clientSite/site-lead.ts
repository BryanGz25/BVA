import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { useSiteLead, type SendLead } from '../../hooks/useSiteLead'
import { clientSite } from '../../content/es'
import type { SiteDemo } from '../../hooks/useSiteDemo'
import type { SiteStyle } from './siteStyles'

const INPUT = 'min-h-11 w-full rounded-md border border-line-dark bg-ink-soft px-3 text-white placeholder:text-muted-on-dark aria-invalid:border-[#fca5a5]'

/**
 * Módulo CRM: el visitante deja sus datos y la empresa lo ve en su panel. Con `send` (sitio real)
 * la solicitud llega a la API; sin él (vista previa) el envío se simula y no sale nada.
 */
@Component({
  selector: 'bva-site-lead',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': '"grid items-start gap-5 bg-ink text-white @2xl:grid-cols-2 " + style().section' },
  template: `
    <div class="flex flex-col gap-2">
      <p class="font-(family-name:--pv-font) text-[1.6rem] font-bold">{{ text.title }}</p>
      <p class="text-[0.9rem] text-[rgba(255,255,255,0.75)]">{{ text.text }}</p>
    </div>
    @if (lead.status() === 'sent') {
      <div role="status" class="flex animate-[rise_320ms_var(--ease-brand)_both] flex-col gap-1 rounded-md bg-[rgba(255,255,255,0.08)] p-4">
        <p class="font-semibold">{{ text.sent }}</p>
        @if (lead.code(); as code) {
          <p class="text-[0.8rem] text-muted-on-dark">{{ text.code(code) }}</p>
        }
      </div>
    } @else {
      @let errors = lead.errors();
      @let values = lead.values();
      <form (submit)="lead.submit($event)" novalidate class="flex flex-col gap-2.5">
        <input name="name" [attr.aria-label]="text.name" [placeholder]="text.name" [value]="values.name" (input)="lead.change('name', val($event))" [attr.aria-invalid]="!!errors.name" aria-describedby="lead-name-err" autocomplete="name" [class]="input" />
        @if (errors.name) { <span id="lead-name-err" class="text-[0.75rem] font-semibold text-[#fca5a5]">{{ errors.name }}</span> }
        <input name="email" type="email" [attr.aria-label]="text.email" [placeholder]="text.email" [value]="values.email" (input)="lead.change('email', val($event))" [attr.aria-invalid]="!!errors.email" aria-describedby="lead-email-err" autocomplete="email" [class]="input" />
        @if (errors.email) { <span id="lead-email-err" class="text-[0.75rem] font-semibold text-[#fca5a5]">{{ errors.email }}</span> }
        <input name="phone" type="tel" inputmode="tel" [attr.aria-label]="text.phone" [placeholder]="text.phone" [value]="values.phone" (input)="lead.change('phone', val($event))" [attr.aria-invalid]="!!errors.whatsapp" aria-describedby="lead-phone-err" autocomplete="tel" [class]="input" />
        @if (errors.whatsapp) { <span id="lead-phone-err" class="text-[0.75rem] font-semibold text-[#fca5a5]">{{ errors.whatsapp }}</span> }
        <textarea name="message" [attr.aria-label]="text.message" [placeholder]="text.message" [value]="values.message" (input)="lead.change('message', val($event))" [attr.aria-invalid]="!!errors.message" aria-describedby="lead-msg-err" rows="3" [class]="input + ' py-2'"></textarea>
        @if (errors.message) { <span id="lead-msg-err" class="text-[0.75rem] font-semibold text-[#fca5a5]">{{ errors.message }}</span> }
        <label class="flex items-start gap-2.5 text-[0.8rem] leading-snug text-[rgba(255,255,255,0.8)]">
          <input type="checkbox" name="consent" [checked]="values.consent" (change)="lead.change('consent', checked($event))" [attr.aria-invalid]="!!errors.consent" class="mt-0.5 size-4 shrink-0 accent-(--pv-accent)" />
          <span>
            {{ text.consent(businessName()) }}
            <button type="button" (click)="demo().openLegal('privacidad')" class="cursor-pointer text-white underline underline-offset-2">{{ text.privacyLink }}</button>
          </span>
        </label>
        @if (errors.consent) { <p role="alert" class="text-[0.8rem] font-semibold text-[#fca5a5]">{{ text.consentError }}</p> }
        @if (lead.status() === 'error') { <p role="alert" class="text-[0.8rem] font-semibold text-[#fca5a5]">{{ text.error }}</p> }
        <button type="submit" [disabled]="lead.status() === 'sending'" [class]="'min-h-11 cursor-pointer px-5 font-semibold disabled:opacity-70 ' + style().buttonOnDark">
          {{ lead.status() === 'sending' ? text.sending : text.send }}
        </button>
      </form>
    }
  `,
})
export class SiteLead {
  readonly style = input.required<SiteStyle>()
  readonly demo = input.required<SiteDemo>()
  readonly businessName = input.required<string>()
  readonly send = input<SendLead>()
  protected readonly text = clientSite.lead
  protected readonly input = INPUT
  protected readonly lead = useSiteLead(() => this.send())
  protected val(event: Event) {
    return (event.target as HTMLInputElement | HTMLTextAreaElement).value
  }
  protected checked(event: Event) {
    return (event.target as HTMLInputElement).checked
  }
}
