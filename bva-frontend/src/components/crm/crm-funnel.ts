import { ChangeDetectionStrategy, Component } from '@angular/core'
import { useCrmLoad } from '../../hooks/useCrmLoad'
import { crm } from '../../content/es'
import { money, valueLabel } from '../../utils/crm'

type Funnel = { stages: { status: string; count: number; value: string }[] }

/** Embudo: cuántos prospectos y cuánto valor hay en cada paso. */
@Component({
  selector: 'bva-crm-funnel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (load.data(); as data) {
      <section [attr.aria-label]="text.funnel.title">
        <ul class="m-0 grid list-none grid-cols-2 gap-2 p-0 sm:grid-cols-5">
          @for (stage of data.stages; track stage.status) {
            <li class="rounded-md bg-subtle p-3">
              <p class="text-xs font-semibold tracking-wide text-dim uppercase">{{ label(stage.status) }}</p>
              <p class="font-display text-xl font-semibold">{{ stage.count }}</p>
              <p class="text-xs wrap-break-word text-dim">{{ money(stage.value) }}</p>
            </li>
          }
        </ul>
      </section>
    }
  `,
})
export class CrmFunnel {
  protected readonly text = crm
  protected readonly load = useCrmLoad<Funnel>(() => '/crm/leads/funnel')
  protected readonly money = money
  protected readonly label = (s: string) => valueLabel(s)
}
