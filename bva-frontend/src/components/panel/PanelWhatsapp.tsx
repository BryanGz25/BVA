import WhatsappInbox from './WhatsappInbox'
import WhatsappRules from './WhatsappRules'
import type { TenantRole } from '../../services/tenantPanelService'

/** Pestaña WhatsApp: la bandeja para el equipo y, para dueño y administrador, las respuestas automáticas. */
export default function PanelWhatsapp({ role }: { role: TenantRole }) {
  const manages = role === 'owner' || role === 'admin'
  return (
    <div className="grid gap-6">
      <WhatsappInbox />
      {manages && <WhatsappRules />}
    </div>
  )
}
