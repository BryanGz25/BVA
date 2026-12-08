import WhatsappBubble from './WhatsappBubble'
import { BTN_LINE, BTN_MAIN, Feedback, INPUT } from '../admin/LiveUi'
import type { WhatsappChatsState } from '../../hooks/useWhatsappChats'
import { chatLabel, phoneOfChat } from '../../utils/whatsappChat'
import { panel } from '../../content/es'

const text = panel.whatsapp.chats

/** Conversación abierta: encabezado con las acciones, mensajes y la caja para responder. */
export default function WhatsappThread({ c }: { c: WhatsappChatsState }) {
  const chatId = c.selected!
  const name = chatLabel({ chatId, name: c.chat?.name ?? null }, text.unknown)
  const phone = phoneOfChat(chatId)
  const paused = c.page?.botPaused ?? c.chat?.botPaused ?? false
  const busy = c.action.busy
  return (
    <>
      <header className="flex flex-wrap items-center gap-2 border-b border-edge px-3 py-2">
        <button type="button" className="cursor-pointer text-sm font-semibold text-dim hover:text-fg md:hidden" onClick={() => c.open(null)}>{text.back}</button>
        <div className="mr-auto grid">
          <strong className="text-sm text-fg">{name}</strong>
          {phone && phone !== name && <span className="text-xs text-dim">{phone}</span>}
        </div>
        {(c.chat?.toAttend ?? 0) > 0 && <button type="button" className={BTN_LINE} disabled={busy} onClick={() => void c.markHandled()}>{text.markHandled}</button>}
        <button type="button" className={BTN_LINE} disabled={busy} onClick={() => void c.setPaused(!paused)}>{paused ? text.resume : text.pause}</button>
      </header>
      {paused && <p className="m-0 bg-surface px-3 py-1 text-xs text-dim">{text.pausedHelp}</p>}
      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3" aria-live="polite" aria-label={text.thread(name)}>
        {c.page?.more && (
          <button type="button" className={`${BTN_LINE} mx-auto mb-3 block`} disabled={busy} onClick={() => void c.loadOlder()}>{text.older}</button>
        )}
        <ul className="m-0 grid list-none gap-2 p-0">
          {(c.page?.messages ?? []).map((m) => <WhatsappBubble key={m.id} m={m} />)}
        </ul>
        <div ref={c.endRef} />
      </div>
      <form
        className="grid gap-2 border-t border-edge p-3"
        onSubmit={(e) => {
          e.preventDefault()
          void c.send()
        }}
      >
        <div className="flex gap-2">
          <textarea
            aria-label={text.placeholder}
            placeholder={text.placeholder}
            className={`${INPUT} min-h-10 flex-1 resize-none py-2`}
            rows={2}
            maxLength={4000}
            value={c.draft}
            disabled={busy}
            onChange={(e) => c.setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                void c.send()
              }
            }}
          />
          <button className={`${BTN_MAIN} self-end`} disabled={busy || !c.draft.trim()}>{text.send}</button>
        </div>
        <Feedback state={c.action.state} />
      </form>
    </>
  )
}
