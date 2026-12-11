import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { FilterChips } from '../ui/filter-chips'
import type { WhatsappChatsState } from '../../hooks/useWhatsappChats'
import { CHAT_FILTERS, chatLabel, chatTime, type ChatFilter } from '../../utils/whatsappChat'
import { panel } from '../../content/es'

/** Conversaciones, la más reciente arriba, con filtros, lo que falta atender y lo que quiere el cliente. */
@Component({
  selector: 'bva-whatsapp-chat-list',
  imports: [FilterChips],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <bva-filter-chips class="border-b border-edge p-3" [options]="filters()" [value]="c().filter()" [label]="text.filtersLabel" (changed)="c().setFilter($any($event))" />
    @if (c().visible().length === 0) {
      <p class="m-0 p-4 text-center text-sm text-dim">{{ text.noMatches }}</p>
    }
    <ul class="m-0 list-none p-0">
      @for (chat of c().visible(); track chat.chatId) {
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
            @if (chat.toAttend > 0 || chat.botPaused || intent(chat.intent)) {
              <span class="flex flex-wrap gap-1">
                @if (chat.toAttend > 0) {
                  <span class="rounded-full bg-blue px-2 text-xs font-semibold text-white">{{ text.toAttend(chat.toAttend) }}</span>
                }
                @if (intent(chat.intent); as tag) {
                  <span [class]="'rounded-full px-2 text-xs ' + (chat.intent === 'queja' ? 'bg-[rgba(196,35,31,0.1)] font-semibold text-error' : 'bg-subtle text-dim')">{{ tag }}</span>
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
  protected readonly intent = (key: string | null | undefined) => (key ? (this.text.intents[key] ?? null) : null)
  protected readonly filters = computed(() =>
    CHAT_FILTERS.map((id: ChatFilter) => ({ id, label: this.text.filters[id], count: this.c().counts()[id] })),
  )
}
