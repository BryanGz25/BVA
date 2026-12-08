import { ChangeDetectionStrategy, Component } from '@angular/core'
import { planCompare as text } from '../../content/es'

/** Tabla comparativa; en pantallas angostas se desplaza dentro de su propio recuadro. */
@Component({
  selector: 'bva-plan-compare-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'region', '[attr.aria-label]': 'text.tableCaption', tabindex: '0', class: 'block overflow-x-auto rounded-lg border border-line' },
  template: `
    <table class="w-full min-w-160 border-collapse text-left text-[0.9rem]">
      <caption class="sr-only">{{ text.tableCaption }}</caption>
      <thead class="bg-mist">
        <tr>
          <th scope="col" class="p-4 font-semibold">{{ text.feature }}</th>
          @for (kind of kinds; track kind) {
            <th scope="col" class="p-4 font-semibold">{{ text.columns[kind] }}</th>
          }
        </tr>
      </thead>
      <tbody>
        @for (row of text.rows; track row.label) {
          <tr>
            <th scope="row" [class]="cell + ' font-semibold'">{{ row.label }}</th>
            @for (kind of kinds; track kind) {
              <td [class]="cell + ' text-muted'">{{ row[kind] }}</td>
            }
          </tr>
        }
      </tbody>
    </table>
  `,
})
export class PlanCompareTable {
  protected readonly text = text
  protected readonly kinds = ['blanca', 'modular', 'medida'] as const
  protected readonly cell = 'border-t border-line p-4 align-top'
}
