import { ChangeDetectionStrategy, Component } from '@angular/core'
import { Button } from '../ui/button'
import { SectionHeading } from '../ui/section-heading'
import { LEGAL, isPlaceholder } from '../../config/legal'
import { PATHS } from '../../routing/paths'
import { trust as text } from '../../content/es'

const CARD = 'flex flex-col gap-3 rounded-lg border border-line-dark bg-[rgba(255,255,255,0.03)] p-6'

/** Portada: quiénes somos, prueba gratis, formas de pago y compromisos. */
@Component({
  selector: 'bva-trust-section',
  imports: [Button, SectionHeading],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <section class="bg-ink py-24 text-white max-[860px]:py-16" aria-labelledby="confianza-title">
      <div class="page-container flex flex-col gap-10">
        <div class="flex flex-col gap-3">
          <bva-section-heading id="confianza-title" [eyebrow]="text.eyebrow" [title]="text.title" [lead]="text.lead" [onDark]="true" />
          @if (identified) {
            <p class="text-[0.9rem] text-muted-on-dark">{{ legalId }}</p>
          }
        </div>
        <ul class="m-0 grid list-none grid-cols-3 gap-grid p-0 max-[960px]:grid-cols-1">
          <li [class]="card + ' border-blue bg-[rgba(47,91,255,0.12)]'">
            <h3 class="text-[1.45rem]">{{ text.trial.title }}</h3>
            <p class="text-muted-on-dark">{{ text.trial.text }}</p>
            <bva-button [to]="preview" className="mt-auto self-start">{{ text.trial.cta }} →</bva-button>
          </li>
          <li [class]="card">
            <h3 class="text-[1.2rem]">{{ text.payments.title }}</h3>
            <ul class="m-0 flex list-none flex-col gap-2 p-0 text-[0.95rem] text-muted-on-dark">
              @for (item of text.payments.items; track item) {
                <li class="flex gap-2.5"><span aria-hidden="true" class="font-bold text-blue-soft">✓</span>{{ item }}</li>
              }
            </ul>
            <p class="mt-auto text-[0.85rem] text-muted-on-dark">{{ text.payments.note }}</p>
          </li>
          <li [class]="card">
            <h3 class="text-[1.2rem]">{{ text.promises.title }}</h3>
            <ul class="m-0 flex list-none flex-col gap-2 p-0 text-[0.95rem] text-muted-on-dark">
              @for (item of text.promises.items; track item) {
                <li class="flex gap-2.5"><span aria-hidden="true" class="font-bold text-blue-soft">✓</span>{{ item }}</li>
              }
            </ul>
          </li>
        </ul>
      </div>
    </section>
  `,
})
export class TrustSection {
  protected readonly text = text
  protected readonly card = CARD
  protected readonly preview = PATHS.blankPreview
  // La razón social y la cédula solo se muestran cuando son reales.
  protected readonly identified = !isPlaceholder(LEGAL.company) && !isPlaceholder(LEGAL.idNumber)
  protected readonly legalId = text.legalId(LEGAL.company, LEGAL.idNumber)
}
