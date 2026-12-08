import { ChangeDetectionStrategy, Component } from '@angular/core'
import { Button } from '../ui/button'
import { PATHS } from '../../routing/paths'
import { hero } from '../../content/es'

/** Texto de la portada: titular en dos líneas, lead y botones. Entrada escalonada al cargar. */
@Component({
  selector: 'bva-hero-copy',
  imports: [Button],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'relative z-1 col-[1/span_7] max-[960px]:col-span-full' },
  template: `
    <h1
      id="hero-title"
      class="text-[clamp(3rem,7.4vw,6.25rem)] leading-[0.98] tracking-[-0.045em] max-[520px]:text-[clamp(2.6rem,13vw,3.4rem)]"
    >
      <span class="block animate-[rise_700ms_var(--ease-brand)_both]">{{ first }}</span>
      <span class="block animate-[rise_700ms_var(--ease-brand)_80ms_both]">{{ middle }} <span class="text-accent">{{ accent }}</span></span>
    </h1>
    <p
      class="mt-8 max-w-136 animate-[rise_700ms_var(--ease-brand)_200ms_both] text-[clamp(1.0625rem,1.4vw,1.25rem)] leading-[1.55] text-muted-on-dark max-[520px]:mt-6 max-[520px]:text-base"
    >
      {{ text.lead }}
    </p>
    <div class="mt-12 flex animate-[rise_700ms_var(--ease-brand)_300ms_both] flex-wrap gap-3 max-[520px]:mt-8 max-[520px]:[&>*]:flex-[1_1_100%]">
      <bva-button [to]="contact">{{ text.primaryCta }}</bva-button>
      <bva-button [to]="services" variant="secondary" [onDark]="true">{{ text.secondaryCta }}</bva-button>
    </div>
  `,
})
export class HeroCopy {
  protected readonly text = hero
  protected readonly first = hero.title[0]
  protected readonly middle = hero.title[1]
  protected readonly accent = hero.title[2]
  protected readonly contact = PATHS.contact
  protected readonly services = PATHS.services
}
