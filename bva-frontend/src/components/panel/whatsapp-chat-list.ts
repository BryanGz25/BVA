import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import type { WhatsappChatsState } from '../../hooks/useWhatsappChats'
import { chatLabel, chatTime } from '../../utils/whatsappChat'
import { panel } from '../../content/es'

/** Conversaciones, la más reciente arriba, con lo que falta atender. */
@Component({
  selector: 'bva-whatsapp-chat-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <ul class="m-0 list-none p-0">
      @for (chat of c().chats() ?? []; track chat.chatId) {
        <li class="border-b border-edge">
          <button
            type="button"
            [attr.aria-current]="chat.chatId === c().selected() ? true : null"
            (click)="c().open(chat.chatId)"
            [class]="'grid w-full cursor-pointer gap-1 px-3 py-3 text-left text-sm text-fg hover:bg-surface ' + (chat.chatId === c().selected() ? 'bg-surface' : '')"
          >
            <span class="flex items-baseline justify-between gap-2">
              <strong class="truncate">{{ label(chat) }}</strong>
              <span class="shrink-0 text-xs text-dim">{{ time(chat.last.at) }}</span>
            </span>
            <span class="truncate text-xs text-dim">{{ chat.last.direction === 'out' ? text.senders[chat.last.sender] + ': ' : '' }}{{ chat.last.text }}</span>
            @if (chat.toAttend > 0 || chat.botPaused) {
              <span class="flex flex-wrap gap-1">
                @if (chat.toAttend > 0) {
                  <span class="rounded-full bg-blue px-2 text-xs font-semibold text-white">{{ text.toAttend(chat.toAttend) }}</span>
                }
                @if (chat.botPaused) {
                  <span class="rounded-full border border-edge px-2 text-xs text-dim">{{ text.pausedBadge }}</span>
                }
              </span>
            }
          </button>
        </li>
      }
    </ul>
  `,
})
export class WhatsappChatList {
  readonly c = input.required<WhatsappChatsState>()
  protected readonly text = panel.whatsapp.chats
  protected readonly time = chatTime
  protected readonly label = (chat: Parameters<typeof chatLabel>[0]) => chatLabel(chat, panel.whatsapp.chats.unknown)
}
