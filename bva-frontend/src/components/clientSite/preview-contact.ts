import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { blankPreview } from '../../content/es'
import type { Draft } from '../../utils/blankPreview'
import { SITE_STYLES, type SiteStyle } from './siteStyles'
import { WhatsappIcon } from '../ui/whatsapp-icon'

const { site } = blankPreview

/** Sección de contacto del sitio del cliente: horario, dirección y botón de WhatsApp. */
@Component({
  selector: 'bva-preview-contact',
  imports: [WhatsappIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': '"grid gap-6 @2xl:grid-cols-2 " + style().alt + " " + style().section' },
  template: `
    <div class="flex flex-col gap-4">
      <p [class]="style().title">{{ text.contactTitle }}</p>
      <dl class="m-0 flex flex-col gap-3">
        @for (row of rows(); track row[0]) {
          <div class="flex flex-col">
            <dt class="text-[0.75rem] font-semibold tracking-widest text-muted uppercase">{{ row[0] }}</dt>
            <dd class="m-0 text-ink">{{ row[1] }}</dd>
          </div>
        }
      </dl>
    </div>
    <div class="flex flex-col items-start justify-center gap-3">
      @if (whatsappHref(); as href) {
        <a
          [href]="href"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex min-h-12 animate-[rise_420ms_var(--ease-brand)_both] items-center gap-2 rounded-md bg-[#25d366] px-5 font-semibold text-ink no-underline hover:brightness-95"
        >
          <bva-whatsapp-icon />{{ text.writeUs }}
        </a>
      } @else {
        <span class="rounded-md border border-dashed border-muted-on-dark px-4 py-3 text-[0.875rem] text-muted">{{ text.noWhatsapp }}</span>
      }
    </div>
  `,
})
export class PreviewContact {
  readonly draft = input.required<Draft>()
  readonly whatsappHref = input<string | null>(null)
  readonly style = input<SiteStyle>(SITE_STYLES.clasico)
  protected readonly text = site
  protected readonly rows = computed(() =>
    ([[site.hoursLabel, this.draft().hours], [site.addressLabel, this.draft().address]] as [string, string][]).filter(([, v]) => v.trim()),
  )
}
