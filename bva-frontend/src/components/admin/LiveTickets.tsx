import LiveTicketDetail from './LiveTicketDetail'
import TicketInbox from './TicketInbox'
import { useAdminRoute } from '../../hooks/useAdminRoute'

/** Soporte: la bandeja (/admin/soporte, ?filtro=…) o un ticket (/admin/soporte/12). */
export default function LiveTickets({ initial }: { initial?: string }) {
  const route = useAdminRoute()
  if (route.id) {
    return <LiveTicketDetail key={route.id} id={route.id} onBack={() => route.openItem('support')} onCompany={(id) => route.openItem('tenants', id)} />
  }
  return <TicketInbox initial={initial} onOpen={(id) => route.openItem('support', id)} />
}
