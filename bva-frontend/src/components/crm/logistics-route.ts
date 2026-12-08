import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { useLogisticsRoute } from '../../hooks/useLogisticsRoute'
import { logisticsRoute } from '../../content/es'
import { SMALL_BUTTON } from './crmClasses'

@Component({
  selector: 'bva-logistics-route',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <details class="rounded-md border border-edge p-3">
      <summary class="cursor-pointer font-semibold">{{ t.title }}</summary>
      @if (r.error()) {
        <p role="alert" class="text-dim">{{ r.error() }}</p>
      }
      <div [attr.aria-busy]="r.busy()" class="grid gap-3 pt-3">
        @if (!r.busy() && !r.stops().length) {
          <p class="text-dim">{{ t.empty }}</p>
        }
        <ol class="grid gap-3">
          @for (stop of r.stops(); track stop.id; let index = $index) {
            <li class="rounded-md bg-subtle p-3">
              <p>{{ stop.position }}. {{ stop.address || t.order + ': ' + stop.orderId }} · {{ status(stop.status) }}</p>
              @if (writable()) {
                <div class="flex flex-wrap gap-2">
                  <button type="button" [class]="small" [disabled]="r.busy() || index === 0" (click)="r.move(index, -1)">{{ t.up }}</button>
                  <button type="button" [class]="small" [disabled]="r.busy() || index === r.stops().length - 1" (click)="r.move(index, 1)">{{ t.down }}</button>
                  <button type="button" [class]="small" [disabled]="r.busy()" (click)="r.mark(stop, 'delivered')">{{ t.delivered }}</button>
                  <button type="button" [class]="small" [disabled]="r.busy()" (click)="r.mark(stop, 'failed')">{{ t.failed }}</button>
                </div>
              }
            </li>
          }
        </ol>
        @if (writable()) {
          <form class="grid gap-2" (submit)="$event.preventDefault(); r.add()">
            <label>{{ t.address }}<input [class]="field" [value]="r.address()" maxlength="255" (input)="r.address.set($any($event.target).value)" /></label>
            <label>{{ t.order }}<input [class]="field" [value]="r.orderId()" inputmode="numeric" (input)="r.orderId.set($any($event.target).value)" /></label>
            <button type="submit" [class]="small" [disabled]="r.busy() || (!r.address().trim() && !r.orderId().trim())">{{ t.add }}</button>
          </form>
        }
      </div>
    </details>
  `,
})
export class LogisticsRoute {
  readonly id = input.required<string | number>()
  readonly writable = input.required<boolean>()
  protected readonly t = logisticsRoute
  protected readonly small = SMALL_BUTTON
  protected readonly field = 'block w-full rounded-md border border-edge bg-surface p-2 text-fg'
  protected readonly r = useLogisticsRoute(() => this.id())
  protected readonly status = (s: 'pending' | 'delivered' | 'failed') => (logisticsRoute as unknown as Record<string, string>)[s]
}
