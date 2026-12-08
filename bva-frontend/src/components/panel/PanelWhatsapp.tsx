import WhatsappInbox from './WhatsappInbox'
import WhatsappRules from './WhatsappRules'
import WhatsappConnection from './WhatsappConnection'
import { useWhatsappConnection } from '../../hooks/useWhatsappConnection'
import { panelWhatsappBase } from '../../services/whatsappConnectionService'
import type { TenantRole } from '../../services/tenantPanelService'

/** Número conectado: solo se monta para quien puede manejarlo (el servidor lo exige igual). */
function ManagedConnection() {
  return <WhatsappConnection c={useWhatsappConnection(panelWhatsappBase)} />
}

/**
 * Pestaña WhatsApp: la bandeja para el equipo y, para dueño y administrador, el número conectado
 * y las respuestas automáticas.
 */
export default function PanelWhatsapp({ role }: { role: TenantRole }) {
  const manages = role === 'owner' || role === 'admin'
  return (
    <div className="grid gap-6">
      {manages && <ManagedConnection />}
      <WhatsappInbox />
      {manages && <WhatsappRules />}
    </div>
  )
}
