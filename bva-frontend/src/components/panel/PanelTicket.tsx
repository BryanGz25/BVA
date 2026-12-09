import PanelState from './PanelState'
import TicketThread from '../admin/TicketThread'
import { BTN_LINE, BTN_MAIN, Feedback, INPUT } from '../admin/LiveUi'
import { useMyTicket } from '../../hooks/useSupportTickets'
import { panel } from '../../content/es'

const text = panel.support

/** Conversación de un ticket con BVA: responder o darlo por resuelto. */
export default function PanelTicket({ id, onChanged }: { id: string; onChanged: () => void }) {
  const t = useMyTicket(id, onChanged)
  const data = t.detail.data
  if (!data) return <PanelState loading={t.detail.loading} error={t.detail.error} empty={false} emptyText="" onRetry={t.detail.reload} />
  const { ticket, messages } = data
  const closed = ticket.status === 'closed'
  return (
    <div className="grid gap-3 border-t border-edge pt-3">
      <TicketThread
        messages={messages.map((m) => ({
          id: m.id,
          body: m.body,
          createdAt: m.createdAt,
          side: m.author === 'user' ? ('end' as const) : ('start' as const),
          who: m.author === 'admin' ? `${text.bva}${m.authorName ? ` · ${m.authorName}` : ''}` : m.mine ? text.you : (m.authorName ?? '—'),
        }))}
      />
      {closed ? (
        <p className="m-0 text-sm text-dim">{text.closedNote}</p>
      ) : (
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            void t.send()
          }}
          className="grid gap-2"
        >
          <label className="flex flex-col gap-1 text-xs font-semibold">
            {text.replyLabel}
            <textarea value={t.reply} rows={3} maxLength={5000} onChange={(e) => t.setReply(e.target.value)} className={`${INPUT} min-h-24 py-2 leading-relaxed`} />
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" disabled={t.busy || !t.reply.trim()} className={`${BTN_MAIN} min-h-10`}>{text.sendReply}</button>
            {ticket.status !== 'resolved' && <button type="button" disabled={t.busy} onClick={() => void t.resolve()} className={`${BTN_LINE} min-h-10`}>{text.resolve}</button>}
          </div>
        </form>
      )}
      <Feedback state={t.state} />
    </div>
  )
}
