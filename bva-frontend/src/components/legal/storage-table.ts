import { ChangeDetectionStrategy, Component } from '@angular/core'
import { STORAGE_ITEMS } from '../../config/legal'
import { legal } from '../../content/es'

const CELL = 'border-b border-line px-3 py-3 align-top'
const STACK = ' max-[720px]:block max-[720px]:border-0 max-[720px]:py-1'

/**
 * Tabla de lo que el sitio guarda en el navegador. En celular cada fila se apila como tarjeta
 * para no obligar a desplazarse de lado.
 */
@Component({
  selector: 'bva-storage-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <div class="overflow-hidden rounded-lg border border-line">
      <table class="w-full border-collapse text-left text-[0.875rem] leading-snug max-[720px]:block">
        <caption class="bg-mist px-3 py-3 text-left font-semibold max-[720px]:block">{{ table.caption }}</caption>
        <thead class="max-[720px]:sr-only">
          <tr>
            @for (label of headers; track label) {
              <th scope="col" [class]="cell + ' font-semibold text-muted'">{{ label }}</th>
            }
          </tr>
        </thead>
        <tbody class="max-[720px]:block">
          @for (item of items; track item.name) {
            <tr class="max-[720px]:block max-[720px]:border-b max-[720px]:border-line max-[720px]:py-2">
              <th scope="row" [class]="cell + ' font-mono text-[0.8rem] font-semibold break-all' + stack">{{ item.name }}</th>
              <td [class]="cell + stack">
                <span class="hidden font-semibold max-[720px]:inline">{{ table.kind }}: </span>{{ item.kind }}
              </td>
              <td [class]="cell + stack">{{ item.purpose }}</td>
              <td [class]="cell + stack">
                <span class="hidden font-semibold max-[720px]:inline">{{ table.duration }}: </span>{{ item.duration }}
              </td>
              <td [class]="cell + stack">
                <span class="hidden font-semibold max-[720px]:inline">{{ table.owner }}: </span>{{ item.owner }}
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class StorageTable {
  protected readonly table = legal.cookies.table
  protected readonly items = STORAGE_ITEMS
  protected readonly cell = CELL
  protected readonly stack = STACK
  protected readonly headers = [this.table.name, this.table.kind, this.table.purpose, this.table.duration, this.table.owner]
}
