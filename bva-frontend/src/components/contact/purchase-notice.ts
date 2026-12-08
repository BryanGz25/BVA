import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { RouterLink } from '@angular/router'
import { PATHS } from '../../routing/paths'
import { contact } from '../../content/es'
import type { Offering } from '../../services/contactService'

const BACK_TO: Record<Offering, string> = {
  white_page: PATHS.blankPreview,
  modular: PATHS.modularPlan,
  custom: PATHS.customIdea,
  agents: PATHS.agents,
}

/**
 * Aviso arriba del formulario cuando la persona viene de armar una página: qué está pidiendo,
 * qué falta y cómo volver a su página o plan (que sigue guardado en el navegador).
 */
@Component({
  selector: 'bva-purchase-notice',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-2 rounded-md border border-[rgba(47,91,255,0.3)] bg-[rgba(47,91,255,0.06)] p-4' },
  template: `
    <span class="text-[0.75rem] font-semibold tracking-[0.12em] text-blue-strong uppercase">{{ text.eyebrow }}</span>
    <p class="font-display text-[1.15rem] font-bold">{{ title() }}</p>
    <p class="text-[0.9rem] leading-snug text-muted">{{ text.text }}</p>
    <a [routerLink]="back()" class="w-fit text-[0.875rem] font-semibold text-blue-strong underline-offset-[3px]">← {{ backLabel() }}</a>
  `,
})
export class PurchaseNotice {
  readonly offering = input.required<Offering>()
  protected readonly text = contact.purchase
  protected readonly title = computed(() => this.text.title(this.text.offerings[this.offering()]))
  protected readonly back = computed(() => BACK_TO[this.offering()])
  protected readonly backLabel = computed(() => this.text.back[this.offering()])
}
