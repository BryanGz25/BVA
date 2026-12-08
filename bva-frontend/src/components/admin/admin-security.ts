import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { admin } from '../../content/es'
import { AdminCard, AdminTable } from './admin-card'

type Block = { id: number; kind: string; target: string; reason: string; since: string }

/** Bloqueos por IP y usuario; solo el super administrador los libera. */
@Component({
  selector: 'bva-admin-security',
  imports: [AdminCard, AdminTable],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <bva-admin-card [title]="text.title" [lead]="text.lead">
      <bva-admin-table [head]="head" [rows]="blocks()">
        <ng-template let-b>
          <td>{{ b.kind }}</td><td>{{ b.target }}</td><td>{{ b.reason }}</td><td>{{ b.since }}</td>
          <td>
            <button type="button" (click)="released.emit(b.id)" class="min-h-9 cursor-pointer rounded-md border border-fg px-3 text-xs font-semibold transition-colors hover:bg-fg hover:text-surface">{{ text.release }}</button>
          </td>
        </ng-template>
      </bva-admin-table>
    </bva-admin-card>
  `,
})
export class AdminSecurity {
  readonly blocks = input.required<readonly Block[]>()
  readonly released = output<number>()
  protected readonly text = admin.security
  protected readonly head = ['Tipo', 'Objetivo', 'Motivo', 'Desde', '']
}
