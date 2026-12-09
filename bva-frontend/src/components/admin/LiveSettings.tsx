import AdminCard from './AdminCard'
import PanelState from '../panel/PanelState'
import SettingsPricing from './SettingsPricing'
import { BTN_MAIN, Feedback, InputField } from './LiveUi'
import { useAdminSettings } from '../../hooks/useAdminSettings'
import { adminLive } from '../../content/es'

const text = adminLive.settings

/** Configuración de la plataforma: precios del sitio y ajustes de soporte. Solo el dueño los cambia. */
export default function LiveSettings() {
  const s = useAdminSettings()
  if (!s.current) {
    return (
      <AdminCard title={text.title}>
        <PanelState loading={s.settings.loading} error={s.settings.error} empty={false} emptyText="" onRetry={s.settings.reload} />
      </AdminCard>
    )
  }
  return (
    <div className="grid gap-6">
      <p className="m-0 text-sm text-dim">{text.ownerOnly}</p>
      <SettingsPricing s={s} />
      <AdminCard title={text.supportTitle} lead={text.supportLead}>
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            void s.saveSupport()
          }}
          className="grid gap-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <InputField label={text.hours} type="number" value={s.support.hours} onChange={(hours) => s.setSupport((v) => ({ ...v, hours }))} />
            <InputField label={text.notifyEmail} type="email" value={s.support.email} onChange={(email) => s.setSupport((v) => ({ ...v, email }))} />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" disabled={s.supportState.busy} className={BTN_MAIN}>{text.saveSupport}</button>
            <Feedback state={s.supportState.state} />
          </div>
        </form>
      </AdminCard>
    </div>
  )
}
