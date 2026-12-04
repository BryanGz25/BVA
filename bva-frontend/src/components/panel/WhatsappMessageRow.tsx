import { BTN_LINE, formatMoment } from '../admin/LiveUi'
import type { InboxMessage } from '../../services/whatsappService'
import { formatChat, replyLink } from '../../utils/whatsapp'
import { panel } from '../../content/es'

const text = panel.whatsapp

type Props = { message: InboxMessage; busy: boolean; onMark: (handled: boolean) => void }

/** Un mensaje: número, texto, qué hizo el bot y, si hace falta, cómo atenderlo. */
export default function WhatsappMessageRow({ message: m, busy, onMark }: Props) {
  const link = replyLink(m.chatId)
  const waiting = !m.answered && !m.handledAt
  return (
    <li className={`grid gap-2 rounded-md border bg-surface p-4 text-sm text-fg ${waiting ? 'border-accent' : 'border-edge'}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="font-semibold tabular-nums">{formatChat(m.chatId)}</span>
        <span className="text-xs text-dim">{formatMoment(m.receivedAt)}</span>
      </div>
      <p className="m-0 whitespace-pre-wrap wrap-break-word">{m.text}</p>
      <p className="m-0 text-xs text-dim">
        {text.bot[m.status]}
        {m.handledAt ? ` · ${text.handledBy(m.handledBy ?? text.someone, formatMoment(m.handledAt))}` : ''}
      </p>
      {!m.answered && (
        <div className="flex flex-wrap gap-2">
          {link && !m.handledAt && (
            <a href={link} target="_blank" rel="noopener noreferrer" className={`${BTN_LINE} inline-flex items-center no-underline`}>{text.reply}</a>
          )}
          <button type="button" className={BTN_LINE} disabled={busy} onClick={() => onMark(!m.handledAt)}>
            {m.handledAt ? text.reopen : text.markHandled}
          </button>
        </div>
      )}
    </li>
  )
}
