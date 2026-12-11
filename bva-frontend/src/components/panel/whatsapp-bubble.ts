import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core'
import type { ChatMessage } from '../../services/whatsappService'
import { BTN_LINE } from '../admin/live-ui'
import { chatTime, waitsForPerson } from '../../utils/whatsappChat'
import { panel } from '../../content/es'

const { chats: text, bot } = panel.whatsapp

/**
 * Un mensaje: el cliente a la izquierda; lo que sale del número (bot o equipo) a la derecha. Si el
 * mensaje espera a una persona, muestra por qué lo dejó la IA y el borrador que propuso.
 */
@Component({
  selector: 'bva-whatsapp-bubble',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': "'flex ' + (out() ? 'justify-end' : 'justify-start')" },
  template: `
    <div class="grid max-w-[80%] gap-1.5">
      <div [class]="'grid gap-1 rounded-lg px-3 py-2 text-sm ' + (out() ? 'bg-blue text-white' : 'border border-edge bg-surface text-fg')">
        @if (out()) {
          <span class="text-xs font-semibold opacity-80">{{ text.senders[m().sender] }}</span>
        } @else if (intent()) {
          <span class="text-xs text-dim">{{ intent() }}</span>
        }
        <p class="m-0 whitespace-pre-wrap wrap-break-word">{{ m().text }}</p>
        <span [class]="'text-right text-xs ' + (out() ? 'opacity-80' : 'text-dim')">{{ time(m().at) }}</span>
        @if (waits()) {
          <span class="text-xs font-semibold text-error">{{ bot[m().status] }}</span>
        }
      </div>
      @if (waits() && (m().note || m().suggestion)) {
        <div class="grid gap-2 rounded-lg border border-dashed border-edge bg-subtle px-3 py-2 text-xs text-fg">
          @if (m().note) {
            <p class="m-0"><strong>{{ text.aiNote }}</strong> {{ m().note }}</p>
          }
          @if (m().suggestion; as suggestion) {
            <p class="m-0 font-semibold text-dim">{{ text.suggestion }}</p>
            <p class="m-0 whitespace-pre-wrap wrap-break-word italic">{{ suggestion }}</p>
            <button type="button" [class]="line + ' justify-self-start'" (click)="use.emit(suggestion)">{{ text.useSuggestion }}</button>
          }
        </div>
      }
    </div>
  `,
})
export class WhatsappBubble {
  readonly m = input.required<ChatMessage>()
  /** El equipo quiere responder con el borrador de la IA (va a la caja de respuesta para revisarlo). */
  readonly use = output<string>()
  protected readonly text = text
  protected readonly bot = bot
  protected readonly line = BTN_LINE
  protected readonly time = chatTime
  protected readonly out = computed(() => this.m().direction === 'out')
  protected readonly waits = computed(() => waitsForPerson(this.m()))
  protected readonly intent = computed(() => {
    const key = this.m().intent
    return key ? (text.intents[key] ?? null) : null
  })
}
