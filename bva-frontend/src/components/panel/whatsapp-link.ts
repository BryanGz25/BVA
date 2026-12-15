import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { BTN_LINE, BTN_MAIN } from '../admin/live-ui'
import type { WhatsappConnectionState } from '../../hooks/useWhatsappConnection'
import { panel } from '../../content/es'

const text = panel.whatsapp.connection

/** Lo que se puede hacer según el estado del número: conectar, escanear el QR o desconectar. */
@Component({
  selector: 'bva-whatsapp-link',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (c().connection(); as connection) {
      @switch (connection.state) {
        @case ('unreachable') {
          <div class="grid gap-2 text-sm text-fg">
            <p class="m-0">{{ text.unreachable }}</p>
            <button type="button" [class]="line + ' w-fit'" (click)="c().reload()">{{ text.retry }}</button>
          </div>
        }
        @case ('STARTING') {
          <p class="m-0 text-sm text-dim" aria-live="polite">{{ text.starting }}</p>
        }
        @case ('SCAN_QR_CODE') {
          <div class="grid gap-3 text-sm text-fg sm:grid-cols-[auto_minmax(0,1fr)] sm:items-start">
            <div class="grid size-64 place-items-center rounded-md border border-edge bg-white p-2">
              @if (c().qr(); as qr) {
                <img [src]="qr" [alt]="text.qrAlt" class="size-full" />
              } @else {
                <span class="text-xs text-dim">{{ text.qrWaiting }}</span>
              }
            </div>
            <div class="grid gap-2">
              <p class="m-0 font-semibold">{{ text.scan }}</p>
              <ol class="m-0 grid gap-1 pl-5">
                @for (step of text.steps; track step) {
                  <li>{{ step }}</li>
                }
              </ol>
            </div>
          </div>
        }
        @case ('WORKING') {
          <div class="grid gap-2 text-sm text-fg">
            <p class="m-0 font-semibold text-success">{{ text.connected(connection.phone ?? '—') }}</p>
            @if (connection.name) {
              <p class="m-0 text-dim">{{ text.connectedAs(connection.name) }}</p>
            }
            @if (c().asking()) {
              <div role="alertdialog" [attr.aria-label]="text.confirm" class="flex flex-wrap items-center gap-2">
                <span class="text-xs font-semibold">{{ text.confirm }}</span>
                <button type="button" [class]="danger" [disabled]="c().action.busy()" (click)="c().disconnect()">{{ text.yes }}</button>
                <button type="button" [class]="line" [disabled]="c().action.busy()" (click)="c().keep()">{{ text.no }}</button>
              </div>
            } @else {
              <button type="button" [class]="line + ' w-fit'" [disabled]="c().action.busy()" (click)="c().ask()">{{ text.disconnect }}</button>
            }
          </div>
        }
        @default {
          <div class="grid gap-2 text-sm text-fg">
            <p class="m-0 text-dim">{{ text.connectLead }}</p>
            <button type="button" [class]="main + ' w-fit'" [disabled]="c().action.busy()" (click)="c().connect()">{{ text.connect }}</button>
          </div>
        }
      }
    }
  `,
})
export class WhatsappLink {
  readonly c = input.required<WhatsappConnectionState>()
  protected readonly text = text
  protected readonly line = BTN_LINE
  protected readonly main = BTN_MAIN
  protected readonly danger = 'min-h-9 cursor-pointer rounded-md border border-error bg-error px-3 text-xs font-semibold text-white'
}
