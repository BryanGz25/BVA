import AdminCard from '../admin/AdminCard'
import PanelState from './PanelState'
import WhatsappChatList from './WhatsappChatList'
import WhatsappThread from './WhatsappThread'
import { useWhatsappChats } from '../../hooks/useWhatsappChats'
import { panel } from '../../content/es'

const text = panel.whatsapp.chats

/** Chats de WhatsApp: la lista a la izquierda y la conversación a la derecha (en el teléfono, una a la vez). */
export default function WhatsappChats() {
  const c = useWhatsappChats()
  return (
    <AdminCard title={text.title} lead={text.lead}>
      {c.chats === null ? (
        <PanelState loading={!c.listError} error={c.listError} empty={false} emptyText="" onRetry={c.reload} />
      ) : c.chats.length === 0 ? (
        <p className="m-0 rounded-md border border-dashed border-edge p-6 text-center text-sm text-dim">{text.empty}</p>
      ) : (
        <div className="grid h-[70vh] min-h-96 overflow-hidden rounded-md border border-edge md:grid-cols-[18rem_1fr]">
          <nav aria-label={text.list} className={`${c.selected ? 'hidden md:block' : 'block'} min-h-0 overflow-y-auto border-edge md:border-r`}>
            <WhatsappChatList c={c} />
          </nav>
          <section className={`${c.selected ? 'flex' : 'hidden md:flex'} min-h-0 flex-col`}>
            {c.selected ? <WhatsappThread c={c} /> : <p className="m-auto px-6 text-center text-sm text-dim">{text.pick}</p>}
          </section>
        </div>
      )}
    </AdminCard>
  )
}
