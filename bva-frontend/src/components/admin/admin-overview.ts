import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { DEMO_AUDIT, DEMO_INCOME, DEMO_STATS } from '../../config/adminDemo'
import { admin } from '../../content/es'
import { AdminCard, AdminTable } from './admin-card'

/** Resumen: cifras clave (calculadas con las empresas y pagos actuales) y últimos movimientos. */
@Component({
  selector: 'bva-admin-overview',
  imports: [AdminCard, AdminTable],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="grid gap-6">
      <ul class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        @for (s of stats(); track s.label) {
          <li class="rounded-lg border border-edge bg-surface p-5 text-fg">
            <p class="text-sm text-dim">{{ s.label }}</p>
            <p class="mt-2 font-display text-3xl font-semibold">{{ s.value }}</p>
          </li>
        }
      </ul>
      <bva-admin-card [title]="text.recent">
        <bva-admin-table [head]="head" [rows]="recent">
          <ng-template let-a><td>{{ a.when }}</td><td>{{ a.who }}</td><td>{{ a.action }}: {{ a.target }}</td></ng-template>
        </bva-admin-table>
      </bva-admin-card>
    </div>
  `,
})
export class AdminOverview {
  readonly stats = input<readonly { label: string; value: string }[]>(DEMO_STATS)
  protected readonly text = admin.overview
  protected readonly head = ['Cuándo', 'Quién', 'Acción']
  protected readonly recent = DEMO_AUDIT.slice(0, 3)
}

/** Ingresos de los últimos seis meses en barras. */
@Component({
  selector: 'bva-admin-income',
  imports: [AdminCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <bva-admin-card [title]="text.title">
      <div class="flex h-56 items-end gap-4" role="img" [attr.aria-label]="text.title">
        @for (i of income; track i.month) {
          <div class="flex flex-1 flex-col items-center gap-2">
            <span class="text-xs font-semibold">{{ i.value }}</span>
            <div class="w-full rounded-t-sm bg-blue" [style.height.%]="(i.value / max) * 100"></div>
            <span class="text-xs text-dim">{{ i.month }}</span>
          </div>
        }
      </div>
    </bva-admin-card>
  `,
})
export class AdminIncome {
  protected readonly text = admin.income
  protected readonly income = DEMO_INCOME
  protected readonly max = Math.max(...DEMO_INCOME.map((i) => i.value))
}
