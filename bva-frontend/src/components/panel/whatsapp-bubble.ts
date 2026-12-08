import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import type { ChatMessage } from '../../services/whatsappService'
import { chatTime, waitsForPerson } from '../../utils/whatsappChat'
import { panel } from '../../content/es'

const { chats: text, bot } = panel.whatsapp

/** Un mensaje: el cliente a la izquierda; lo que sale del número (bot o equipo) a la derecha. */
@Component({
  selector: 'bva-whatsapp-bubble',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': "'flex ' + (out() ? 'justify-end' : 'justify-start')" },
  template: `
    <div [class]="'grid max-w-[80%] gap-1 rounded-lg px-3 py-2 text-sm ' + (out() ? 'bg-blue text-white' : 'border border-edge bg-surface text-fg')">
      @if (out()) {
        <span class="text-xs font-semibold opacity-80">{{ text.senders[m().sender] }}</span>
      }
      <p class="m-0 whitespace-pre-wrap wrap-break-word">{{ m().text }}</p>
      <span [class]="'text-right text-xs ' + (out() ? 'opacity-80' : 'text-dim')">{{ time(m().at) }}</span>
      @if (waits()) {
        <span class="text-xs font-semibold text-error">{{ bot[m().status] }}</span>
      }
    </div>
  `,
})
export class WhatsappBubble {
  readonly m = input.required<ChatMessage>()
  protected readonly text = text
  protected readonly bot = bot
  protected readonly time = chatTime
  protected readonly out = computed(() => this.m().direction === 'out')
  protected readonly waits = computed(() => waitsForPerson(this.m()))
}
