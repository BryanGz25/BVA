import AdminCard from '../admin/AdminCard'
import PanelState from '../panel/PanelState'
import Field from '../ui/Field'
import { FIELD_INPUT_CLASS } from '../ui/formClasses'
import { useCrmAvailability } from '../../hooks/useCrmAvailability'
import { crm } from '../../content/es'
import { money, percent } from '../../utils/crm'
import { BADGE_TONE, PRIMARY_BUTTON } from './crmClasses'

const { availability: text } = crm

/** Qué propiedades están libres entre dos fechas. */
export default function CrmAvailability() {
  const state = useCrmAvailability()
  const { data, loading, error, reload } = state.result
  const items = data?.items ?? []
  return (
    <AdminCard title={text.title} lead={text.lead}>
      <div className="grid gap-4 p-0.5">
        {state.rate !== undefined && <p className="text-sm font-semibold">{text.occupancy(percent(state.rate))}</p>}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            state.search()
          }}
          className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
        >
          <Field id="availability-from" label={crm.fields.checkIn}>
            <input id="availability-from" type="date" value={state.from} onChange={(e) => state.setFrom(e.target.value)} className={FIELD_INPUT_CLASS} />
          </Field>
          <Field id="availability-to" label={crm.fields.checkOut}>
            <input id="availability-to" type="date" value={state.to} onChange={(e) => state.setTo(e.target.value)} className={FIELD_INPUT_CLASS} />
          </Field>
          <button type="submit" disabled={!state.valid} className={`${PRIMARY_BUTTON} min-h-12`}>{text.search}</button>
        </form>
        {state.searched && (
          <>
            <PanelState loading={loading} error={error} empty={!loading && !error && items.length === 0} emptyText={text.empty} onRetry={reload} />
            {!loading && !error && (
              <ul className="m-0 grid list-none gap-2 p-0">
                {items.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-edge p-3 text-sm">
                    <span className="min-w-0 wrap-break-word">
                      <strong>{String(p.name)}</strong> · {crm.row.capacity(Number(p.capacity))} · {crm.row.perNight(money(p.basePrice))}
                    </span>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${p.available ? BADGE_TONE.ok : BADGE_TONE.off}`}>
                      {p.available ? text.free : text.busy}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </AdminCard>
  )
}
