import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core'
import { BTN_LINE, BTN_MAIN, INPUT } from '../admin/live-ui'
import type { AgentRunActionsState } from '../../hooks/useAgentRunActions'
import { doneMode, type WhatsappItem } from '../../utils/agentActions'
import { agentSections } from '../../content/es'

/**
 * Mensajes del resultado listos para WhatsApp: cada uno con su botón. Lo ya enviado o abierto queda
 * marcado. En Atención se indica el teléfono del cliente (la consulta del panel no lo guarda).
 */
@Component({
  selector: 'bva-agent-whatsapp-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-3' },
  template: `
    <p class="m-0 text-xs text-dim">{{ text.whatsappNote }}</p>
    @if (items().length === 0) {
      <p class="m-0 text-sm text-dim">{{ text.nothing }}</p>
    }
    <ul class="m-0 grid list-none gap-2 p-0">
      @for (item of items(); track item.key) {
        <li class="grid gap-2 rounded-md border border-edge p-3 text-sm">
          @if (item.who) {
            <p class="m-0 font-semibold wrap-break-word">{{ item.who }} @if (item.phone) { <span class="font-normal text-dim">· {{ item.phone }}</span> }</p>
          }
          @if (item.detail) {
            <p class="m-0 text-xs text-dim">{{ item.detail }}</p>
          }
          <p class="m-0 whitespace-pre-line wrap-break-word">{{ item.text }}</p>
          <div class="flex flex-wrap items-end gap-2">
            @if (askPhone()) {
              <label class="grid gap-1 text-xs font-semibold">
                {{ text.phoneLabel }}
                <input [class]="field" type="tel" inputmode="tel" autocomplete="off" placeholder="8888 1234" [value]="phone()" (input)="phone.set($any($event.target).value)" />
              </label>
            }
            @switch (mode(item.key)) {
              @case ('sent') {
                <span class="text-xs font-semibold text-success">✓ {{ text.whatsappSent }}</span>
              }
              @default {
                @if (mode(item.key) === 'link') {
                  <span class="text-xs font-semibold text-success">✓ {{ text.whatsappOpened }}</span>
                }
                <button
                  type="button"
                  [class]="mode(item.key) ? line : main"
                  [disabled]="!canAct() || s().busy() !== null || (askPhone() && !phone().trim())"
                  (click)="s().perform('whatsapp', item.key, askPhone() ? phone() : undefined)"
                >{{ s().busy() === 'whatsapp:' + item.key ? text.working : text.whatsapp }}</button>
              }
            }
          </div>
        </li>
      }
    </ul>
  `,
})
export class AgentWhatsappList {
  readonly items = input.required<WhatsappItem[]>()
  readonly s = input.required<AgentRunActionsState>()
  readonly canAct = input(true)
  readonly askPhone = input(false)
  protected readonly text = agentSections.actions
  protected readonly line = BTN_LINE
  protected readonly main = BTN_MAIN
  protected readonly field = INPUT
  protected readonly phone = signal('')
  protected readonly mode = (key: string) => doneMode(this.s().done(), 'whatsapp', key)
}
