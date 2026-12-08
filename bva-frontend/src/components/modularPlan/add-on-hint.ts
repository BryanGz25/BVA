import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core'
import { modularPlan } from '../../content/es'
import { formatColones, type AddOnHint as Hint } from '../../utils/pricing'

const { guide, modules } = modularPlan

/**
 * Compara el plan actual con el de un módulo más: aparece solo cuando sumar ese módulo cuesta
 * menos que su precio de lista (descuento de paquete o tope mensual), con un botón para activarlo.
 */
@Component({
  selector: 'bva-add-on-hint',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (hint(); as h) {
      @for (k of [h.id]; track k) {
        <div role="status" class="flex animate-[fade-in_300ms_ease-out_both] flex-wrap items-center justify-between gap-3 rounded-md border border-[rgba(15,118,110,0.3)] bg-[rgba(15,118,110,0.06)] p-4">
          <div class="flex min-w-0 flex-[1_1_220px] flex-col gap-1">
            <p class="text-[0.875rem] font-semibold text-success">{{ guide.addOnTitle }}</p>
            <p class="text-[0.85rem] leading-snug text-muted">{{ message() }}</p>
          </div>
          <button type="button" (click)="activate.emit(h.id)" class="inline-flex min-h-10 cursor-pointer items-center rounded-md bg-success px-4 text-[0.85rem] font-semibold text-white transition-opacity hover:opacity-90">{{ guide.addOnCta(name()) }}</button>
        </div>
      }
    }
  `,
})
export class AddOnHint {
  readonly hint = input<Hint | null>(null)
  readonly activate = output<string>()
  protected readonly guide = guide
  protected readonly name = computed(() => {
    const h = this.hint()
    return h ? (modules.find((m) => m.id === h.id)?.name ?? h.id) : ''
  })
  protected readonly message = computed(() => {
    const h = this.hint()
    if (!h) return ''
    return h.extraPerMonth === 0 ? guide.addOnFree(this.name()) : guide.addOn(this.name(), `+${formatColones(h.extraPerMonth)}`, formatColones(h.savedPerMonth))
  })
}
