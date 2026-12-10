import AdminCard from './AdminCard'
import PanelState from '../panel/PanelState'
import DecorPicker from '../ui/DecorPicker'
import { BTN_MAIN, Feedback } from './LiveUi'
import { useAdminSettings } from '../../hooks/useAdminSettings'
import { adminLive, decor as decorText } from '../../content/es'

const text = adminLive.settings

/** Decoración de temporada de la web de BVA (banderas en septiembre, luces en Navidad…). Solo el dueño la cambia. */
export default function LiveDecor() {
  const s = useAdminSettings()
  if (!s.current) {
    return (
      <AdminCard title={text.decorTitle}>
        <PanelState loading={s.settings.loading} error={s.settings.error} empty={false} emptyText="" onRetry={s.settings.reload} />
      </AdminCard>
    )
  }
  return (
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
        <p className="m-0 text-xs text-dim">{text.ownerOnly}</p>
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={s.decorState.busy} className={BTN_MAIN}>{text.saveDecor}</button>
          <Feedback state={s.decorState.state} />
        </div>
      </form>
    </AdminCard>
  )
}
