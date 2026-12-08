import AdminCard from '../admin/AdminCard'
import PanelState from './PanelState'
import WhatsappLink from './WhatsappLink'
import { Feedback, SelectField } from '../admin/LiveUi'
import type { WhatsappConnectionState } from '../../hooks/useWhatsappConnection'
import type { WhatsappPurpose } from '../../services/whatsappConnectionService'
import { formatColones } from '../../utils/pricing'
import { panel } from '../../content/es'

const text = panel.whatsapp.connection

/** Número de WhatsApp de la empresa. Lo usan el panel (dueño y administrador) y /admin. */
export default function WhatsappConnection({ c, admin = false }: { c: WhatsappConnectionState; admin?: boolean }) {
  const connection = c.connection
  return (
    <AdminCard title={text.title} lead={text.lead}>
      {!connection ? (
        <PanelState loading={c.loading} error={c.error} empty={false} emptyText="" onRetry={c.reload} />
      ) : !connection.enabled ? (
        <p className="m-0 text-sm text-dim">{admin ? text.offAdmin : text.off(formatColones(Number(connection.monthlyPrice)))}</p>
      ) : !connection.configured ? (
        <p className="m-0 text-sm text-dim">{text.notConfigured}</p>
      ) : (
        <div className="grid gap-4">
          <WhatsappLink c={c} />
          <div className="max-w-xs">
            <SelectField label={text.purpose} value={connection.purpose} disabled={c.action.busy} onChange={(p) => void c.setPurpose(p as WhatsappPurpose)}>
              {(Object.keys(text.purposes) as WhatsappPurpose[]).map((key) => (
                <option key={key} value={key}>{text.purposes[key]}</option>
              ))}
            </SelectField>
          </div>
        </div>
      )}
      <div className="mt-3" aria-live="polite">
        <Feedback state={c.action.state} />
      </div>
    </AdminCard>
  )
}
