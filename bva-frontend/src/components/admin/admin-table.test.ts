import { ChangeDetectionStrategy, Component } from '@angular/core'
import { expect, it } from 'vitest'
import { AdminTable } from './admin-card'
import { render, waitFor } from '../../test/render'

@Component({
  selector: 'bva-table-host',
  imports: [AdminTable],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <bva-admin-table [head]="['Empresa', 'Monto']" [rows]="rows">
      <ng-template let-r><td>{{ r.name }}</td><td>{{ r.amount }}</td></ng-template>
    </bva-admin-table>
  `,
})
class TableHost {
  readonly rows = [
    { name: 'Café', amount: '₡1 000' },
    { name: 'Taller', amount: '₡2 000' },
  ]
}

it('cada celda lleva el nombre de su columna, para mostrarse como tarjeta en celular', async () => {
  const fixture = await render(TableHost)
  const cells = () => [...fixture.nativeElement.querySelectorAll('tbody td')] as HTMLElement[]
  await waitFor(() => expect(cells().map((c) => c.dataset['label'])).toEqual(['Empresa', 'Monto', 'Empresa', 'Monto']))
  fixture.destroy()
})
