import AdminCard from './AdminCard'
import PanelState from '../panel/PanelState'
import SettingsPricing from './SettingsPricing'
import DecorPicker from '../ui/DecorPicker'
import { BTN_MAIN, Feedback, InputField } from './LiveUi'
import { useAdminSettings } from '../../hooks/useAdminSettings'
import { adminLive, decor as decorText } from '../../content/es'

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
      <AdminCard title={text.decorTitle} lead={text.decorLead}>
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            void s.saveDecor()
          }}
          className="grid gap-4"
        >
          <DecorPicker name="bva-decor" value={s.decor} onChange={s.setDecor} />
          <p className="m-0 text-xs text-dim">{decorText.note}</p>
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" disabled={s.decorState.busy} className={BTN_MAIN}>{text.saveDecor}</button>
            <Feedback state={s.decorState.state} />
          </div>
        </form>
      </AdminCard>
    </div>
  )
}
