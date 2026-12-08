import AdminCard, { Badge } from './AdminCard'
import WhatsappConnection from '../panel/WhatsappConnection'
import { BTN_LINE, BTN_MAIN, InputField } from './LiveUi'
import { useAdminWhatsapp } from '../../hooks/useAdminWhatsapp'
import { adminLive } from '../../content/es'

const text = adminLive.detail.whatsapp

/** Pestaña WhatsApp de una empresa en /admin: el servicio (activo y mensualidad) y su número. */
export default function LiveCompanyWhatsapp({ tenantId }: { tenantId: string }) {
  const w = useAdminWhatsapp(tenantId)
  const connection = w.c.connection
  const busy = w.c.action.busy
  return (
    <div className="grid gap-6">
      <AdminCard title={text.title} lead={text.lead}>
        {connection && (
          <div className="grid gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <Badge>{connection.enabled ? text.active : text.inactive}</Badge>
              {connection.enabled ? (
                <button type="button" className={BTN_LINE} disabled={busy} onClick={() => void w.toggle(false)}>{text.disable}</button>
              ) : (
                <button type="button" className={BTN_MAIN} disabled={busy} onClick={() => void w.toggle(true)}>{text.enable}</button>
              )}
            </div>
            {connection.enabled && <p className="m-0 text-xs text-dim">{text.disableHelp}</p>}
            <form
              className="flex flex-wrap items-end gap-3"
              onSubmit={(e) => {
                e.preventDefault()
                void w.savePrice()
              }}
            >
              <InputField label={text.price} value={w.price} onChange={w.setPrice} type="number" />
              <button className={BTN_LINE} disabled={busy || !w.priceValid}>{text.savePrice}</button>
            </form>
          </div>
        )}
      </AdminCard>
      <WhatsappConnection c={w.c} admin />
    </div>
  )
}
