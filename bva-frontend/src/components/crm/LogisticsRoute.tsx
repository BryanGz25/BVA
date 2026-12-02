import { useLogisticsRoute } from '../../hooks/useLogisticsRoute'
import { logisticsRoute as t } from '../../content/es'
import { SMALL_BUTTON } from './crmClasses'

const INPUT = 'block w-full rounded-md border border-edge bg-surface p-2 text-fg'

export default function LogisticsRoute({ id, writable }: { id: string | number; writable: boolean }) {
  const state = useLogisticsRoute(id)
  return <details className="rounded-md border border-edge p-3">
    <summary className="cursor-pointer font-semibold">{t.title}</summary>
    {state.error && <p role="alert" className="text-dim">{state.error}</p>}
    <div aria-busy={state.busy} className="grid gap-3 pt-3">
      {!state.busy && !state.stops.length && <p className="text-dim">{t.empty}</p>}
      <ol className="grid gap-3">
        {state.stops.map((stop, index) => <li key={stop.id} className="rounded-md bg-subtle p-3">
          <p>{stop.position}. {stop.address || `${t.order}: ${stop.orderId}`} · {t[stop.status]}</p>
          {writable && <div className="flex flex-wrap gap-2">
            <button className={SMALL_BUTTON} disabled={state.busy || index === 0} onClick={() => void state.move(index, -1)}>{t.up}</button>
            <button className={SMALL_BUTTON} disabled={state.busy || index === state.stops.length - 1} onClick={() => void state.move(index, 1)}>{t.down}</button>
            <button className={SMALL_BUTTON} disabled={state.busy} onClick={() => void state.mark(stop, 'delivered')}>{t.delivered}</button>
            <button className={SMALL_BUTTON} disabled={state.busy} onClick={() => void state.mark(stop, 'failed')}>{t.failed}</button>
          </div>}
        </li>)}
      </ol>
      {writable && <form className="grid gap-2" onSubmit={(event) => { event.preventDefault(); void state.add() }}>
        <label>{t.address}<input className={INPUT} value={state.address} maxLength={255} onChange={(e) => state.setAddress(e.target.value)} /></label>
        <label>{t.order}<input className={INPUT} value={state.orderId} inputMode="numeric" onChange={(e) => state.setOrderId(e.target.value)} /></label>
        <button className={SMALL_BUTTON} disabled={state.busy || (!state.address.trim() && !state.orderId.trim())}>{t.add}</button>
      </form>}
    </div>
  </details>
}
