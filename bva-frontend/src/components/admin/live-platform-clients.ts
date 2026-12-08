import { ChangeDetectionStrategy, Component } from '@angular/core'
import { AdminCard, AdminTable } from './admin-card'
import { BTN_MAIN, INPUT } from './live-ui'
import { usePlatformClients } from '../../hooks/usePlatformClients'
import { adminLive } from '../../content/es'

@Component({
  selector: 'bva-live-platform-clients',
  imports: [AdminCard, AdminTable],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <bva-admin-card [title]="text.title" [lead]="text.lead">
      <form class="grid gap-3" (submit)="submit($event)">
        <label class="grid gap-1 text-sm text-fg">
          {{ text.days }}
          <input [class]="input" type="number" min="7" max="90" required [value]="a.days()" [disabled]="a.busy()" (input)="a.setDays($any($event.target).value)" />
        </label>
        <button type="submit" [class]="main + ' justify-self-start'" [disabled]="a.busy()">{{ a.busy() ? text.busy : text.execute }}</button>
      </form>
      @if (a.error()) {
        <p role="alert" class="mt-4 text-error">{{ a.error() }}</p>
      }
      @if (a.run(); as run) {
        <section [attr.aria-label]="text.result" aria-live="polite" class="mt-4 grid gap-3 text-fg">
          <h3 class="font-semibold">{{ text.status[run.result] }}</h3>
          @if (run.reviewReason) {
            <p>{{ run.reviewReason }}</p>
          }
          @if (run.error) {
            <p role="alert" class="text-error">{{ run.error }}</p>
          }
          @if (run.output; as output) {
            <p class="whitespace-pre-wrap">{{ output.resumen }}</p>
            <bva-admin-table [paginate]="false" [head]="head" [rows]="output.clientes">
              <ng-template let-client>
                <td>{{ client.empresa }}</td>
                <td>{{ client.riesgo }}</td>
                <td>{{ client.motivo }}</td>
                <td>{{ client.accion }}</td>
              </ng-template>
            </bva-admin-table>
          } @else {
            <p>{{ text.noOutput }}</p>
          }
        </section>
      }
    </bva-admin-card>
  `,
})
export class LivePlatformClients {
  protected readonly text = adminLive.clients
  protected readonly head = [...adminLive.clients.head]
  protected readonly input = INPUT
  protected readonly main = BTN_MAIN
  protected readonly a = usePlatformClients()

  protected submit(event: Event) {
    event.preventDefault()
    void this.a.execute()
  }
}
