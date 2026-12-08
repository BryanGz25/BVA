import type { ChatMessage } from '../../services/whatsappService'
import { chatTime, waitsForPerson } from '../../utils/whatsappChat'
import { panel } from '../../content/es'

const { chats: text, bot } = panel.whatsapp

/** Un mensaje: el cliente a la izquierda; lo que sale del número (bot o equipo) a la derecha. */
export default function WhatsappBubble({ m }: { m: ChatMessage }) {
  const out = m.direction === 'out'
  return (
    <li className={`flex ${out ? 'justify-end' : 'justify-start'}`}>
      <div className={`grid max-w-[80%] gap-1 rounded-lg px-3 py-2 text-sm ${out ? 'bg-blue text-white' : 'border border-edge bg-surface text-fg'}`}>
        {out && <span className="text-xs font-semibold opacity-80">{text.senders[m.sender]}</span>}
        <p className="m-0 whitespace-pre-wrap wrap-break-word">{m.text}</p>
        <span className={`text-right text-xs ${out ? 'opacity-80' : 'text-dim'}`}>{chatTime(m.at)}</span>
        {waitsForPerson(m) && <span className="text-xs font-semibold text-error">{bot[m.status]}</span>}
      </div>
    </li>
  )
}
