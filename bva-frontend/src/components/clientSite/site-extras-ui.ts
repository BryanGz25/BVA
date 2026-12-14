import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { SiteLegalLinks, SiteLegalPanel } from './site-legal'
import { blankPreview, clientSite, type SiteExtras } from '../../content/es'
import type { Draft } from '../../utils/blankPreview'
import type { SiteDemo } from '../../hooks/useSiteDemo'

/** Módulo de promociones: franja arriba de la página con la promoción vigente. */
@Component({
  selector: 'bva-site-promo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-(--pv-accent) px-5 py-2.5 text-center text-[0.85rem] text-(--pv-on-accent)' },
  template: `
    <span class="rounded-full bg-[rgba(0,0,0,0.18)] px-2 py-0.5 text-[0.65rem] font-bold tracking-widest uppercase">{{ text.badge }}</span>
    <span class="font-semibold">{{ extras().promo.title }}</span>
    <span class="opacity-85">{{ extras().promo.text }}</span>
  `,
})
export class SitePromo {
  readonly extras = input.required<SiteExtras>()
  protected readonly text = clientSite.promo
}

/**
 * Pie de la página del cliente: datos del negocio, redes y avisos legales generados con su
 * nombre (privacidad, cookies y, si tiene agente, uso de IA). Sus clientes finales siempre saben
 * quién usa sus datos y cómo pedir que los borren.
 */
@Component({
  selector: 'bva-site-footer',
  imports: [SiteLegalLinks, SiteLegalPanel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block bg-ink text-[0.8rem] text-muted-on-dark' },
  template: `
    <bva-site-legal-panel [demo]="demo()" [name]="name()" [contact]="contact()" />
    <div class="flex flex-col gap-4 px-5 py-8 @2xl:flex-row @2xl:items-end @2xl:justify-between @2xl:px-10">
      <div class="flex flex-col gap-1">
        <p class="font-(family-name:--pv-font) text-[1.05rem] font-bold text-white">{{ name() }}</p>
        <p>{{ draft().hours }}</p>
        <p>{{ draft().address }}</p>
      </div>
      <div class="flex flex-col gap-2 @2xl:items-end">
        <ul class="m-0 flex list-none flex-wrap gap-3 p-0">
          @for (s of social; track s) {
            <li class="rounded-full border border-line-dark px-3 py-1 text-white">{{ s }}</li>
          }
        </ul>
        <bva-site-legal-links [demo]="demo()" [withAi]="withAi()" />
        <p>{{ footerText() }}</p>
      </div>
    </div>
  `,
})
export class SiteFooter {
  readonly draft = input.required<Draft>()
  readonly demo = input.required<SiteDemo>()
  readonly withAi = input(false)
  protected readonly social = clientSite.social
  protected readonly name = computed(() => this.draft().name.trim() || '—')
  protected readonly contact = computed(() => {
    const digits = this.draft().whatsapp.replace(/\D/g, '')
    return digits.length === 8 ? `WhatsApp +506 ${digits}` : this.draft().address
  })
  protected readonly footerText = computed(() => blankPreview.site.footer(this.name()))
}

/** Módulo de agentes de IA: chat flotante que responde con los datos reales del negocio. */
@Component({
  selector: 'bva-site-chat',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'pointer-events-none sticky bottom-3 z-30 flex flex-col items-end gap-2 px-3' },
  template: `
    @if (demo().chatOpen()) {
      <div
        role="dialog"
        [attr.aria-label]="text.title(draft().name)"
        class="pointer-events-auto flex w-[min(20rem,100%)] animate-[rise_320ms_var(--ease-brand)_both] flex-col overflow-hidden rounded-lg border border-line bg-white shadow-xl"
      >
        <p class="bg-(--pv-accent) px-4 py-2.5 text-[0.85rem] font-semibold text-(--pv-on-accent)">{{ text.title(draft().name) }}</p>
        <ul aria-live="polite" class="m-0 flex max-h-56 list-none flex-col gap-2 overflow-y-auto p-3">
          @for (m of demo().messages(); track $index) {
            <li [class]="'max-w-[85%] rounded-lg px-3 py-2 text-[0.8rem] ' + (m.from === 'agente' ? 'self-start bg-mist text-ink' : 'self-end bg-(--pv-accent) text-(--pv-on-accent)')">{{ m.text }}</li>
          }
        </ul>
        <div class="flex flex-wrap gap-1.5 border-t border-line p-2.5">
          @for (q of text.quick; track q; let i = $index) {
            <button type="button" (click)="demo().ask(q, answers()[i] ?? '')" class="cursor-pointer rounded-full border border-line px-2.5 py-1 text-[0.72rem] font-semibold text-ink hover:border-ink">{{ q }}</button>
          }
        </div>
      </div>
    }
    <button
      type="button"
      (click)="demo().toggleChat()"
      [attr.aria-expanded]="demo().chatOpen()"
      class="pointer-events-auto flex min-h-12 cursor-pointer items-center gap-2 rounded-full bg-(--pv-accent) px-4 text-[0.85rem] font-semibold text-(--pv-on-accent) shadow-lg"
    >
      <span aria-hidden="true">💬</span>{{ demo().chatOpen() ? text.close : text.open }}
    </button>
  `,
})
export class SiteChat {
  readonly draft = input.required<Draft>()
  readonly demo = input.required<SiteDemo>()
  protected readonly text = clientSite.chat
  protected readonly answers = computed(() => [
    this.text.hoursAnswer(this.draft().hours),
    this.text.addressAnswer(this.draft().address),
    this.text.bookAnswer,
  ])
}
