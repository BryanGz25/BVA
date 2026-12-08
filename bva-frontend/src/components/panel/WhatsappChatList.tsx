import type { WhatsappChatsState } from '../../hooks/useWhatsappChats'
import { chatLabel, chatTime } from '../../utils/whatsappChat'
import { panel } from '../../content/es'

const text = panel.whatsapp.chats

/** Conversaciones, la más reciente arriba, con lo que falta atender. */
export default function WhatsappChatList({ c }: { c: WhatsappChatsState }) {
  return (
    <ul className="m-0 list-none p-0">
      {(c.chats ?? []).map((chat) => {
        const active = chat.chatId === c.selected
        const prefix = chat.last.direction === 'out' ? `${text.senders[chat.last.sender]}: ` : ''
        return (
          <li key={chat.chatId} className="border-b border-edge">
            <button
              type="button"
              aria-current={active || undefined}
              onClick={() => c.open(chat.chatId)}
              className={`grid w-full cursor-pointer gap-1 px-3 py-3 text-left text-sm text-fg hover:bg-surface ${active ? 'bg-surface' : ''}`}
            >
              <span className="flex items-baseline justify-between gap-2">
                <strong className="truncate">{chatLabel(chat, text.unknown)}</strong>
                <span className="shrink-0 text-xs text-dim">{chatTime(chat.last.at)}</span>
              </span>
              <span className="truncate text-xs text-dim">{prefix}{chat.last.text}</span>
              {(chat.toAttend > 0 || chat.botPaused) && (
                <span className="flex flex-wrap gap-1">
                  {chat.toAttend > 0 && <span className="rounded-full bg-blue px-2 text-xs font-semibold text-white">{text.toAttend(chat.toAttend)}</span>}
                  {chat.botPaused && <span className="rounded-full border border-edge px-2 text-xs text-dim">{text.pausedBadge}</span>}
                </span>
              )}
            </button>
          </li>
        )
      })}
    </ul>
  )
}
