import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { clientSite } from '../../content/es'
import type { SiteDemo, SiteLegalDoc } from '../../hooks/useSiteDemo'

const { legal } = clientSite

/** Enlaces legales del pie de la página del cliente; el chat solo cuando el sitio tiene agente. */
@Component({
  selector: 'bva-site-legal-links',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <ul class="m-0 flex list-none flex-wrap gap-x-3 gap-y-1 p-0">
      @for (doc of docs(); track doc) {
        <li>
          <button
            type="button"
            (click)="demo().openLegal(doc)"
            [attr.aria-expanded]="demo().legal() === doc"
            class="cursor-pointer text-white underline decoration-line-dark underline-offset-4 hover:decoration-white"
          >{{ nav[doc] }}</button>
        </li>
      }
    </ul>
  `,
})
export class SiteLegalLinks {
  readonly demo = input.required<SiteDemo>()
  readonly withAi = input(false)
  protected readonly nav = legal.nav
  protected readonly docs = computed<SiteLegalDoc[]>(() => (this.withAi() ? ['privacidad', 'cookies', 'ia'] : ['privacidad', 'cookies']))
}

/**
 * Aviso legal de la página del cliente, generado con su nombre: privacidad (el negocio es el
 * responsable y BVA el encargado), cookies y uso de IA. Se abre sobre el pie de la página.
 */
@Component({
  selector: 'bva-site-legal-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (doc(); as d) {
      <section
        role="region"
        [attr.aria-label]="d.title"
        class="flex animate-[fade-in_240ms_ease-out_both] flex-col gap-3 border-t border-line-dark bg-ink-soft px-5 py-6 text-[0.85rem] leading-relaxed text-[rgba(255,255,255,0.82)] @2xl:px-10"
      >
        <div class="flex items-center justify-between gap-3">
          <p class="font-semibold text-white">{{ d.title }}</p>
          <button type="button" (click)="demo().closeLegal()" class="cursor-pointer rounded-sm px-2 py-1 text-[0.8rem] font-semibold text-white hover:bg-white/10">{{ text.close }}</button>
        </div>
        @for (p of paragraphs(); track p) {
          <p>{{ p }}</p>
        }
        <p class="text-[0.75rem] text-muted-on-dark">{{ text.poweredBy }}</p>
      </section>
    }
  `,
})
export class SiteLegalPanel {
  readonly demo = input.required<SiteDemo>()
  readonly name = input.required<string>()
  readonly contact = input.required<string>()
  protected readonly text = legal
  protected readonly doc = computed(() => {
    const open = this.demo().legal()
    return open ? legal.docs[open] : null
  })
  protected readonly paragraphs = computed(() => this.doc()?.body({ name: this.name(), contact: this.contact() }) ?? [])
}
