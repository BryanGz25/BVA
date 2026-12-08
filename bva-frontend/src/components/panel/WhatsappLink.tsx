import { BTN_LINE, BTN_MAIN } from '../admin/LiveUi'
import type { WhatsappConnectionState } from '../../hooks/useWhatsappConnection'
import { panel } from '../../content/es'

const text = panel.whatsapp.connection
const DANGER = 'min-h-9 cursor-pointer rounded-md border border-error bg-error px-3 text-xs font-semibold text-white'

/** Lo que se puede hacer según el estado del número: conectar, escanear el QR o desconectar. */
export default function WhatsappLink({ c }: { c: WhatsappConnectionState }) {
  const connection = c.connection!
  const busy = c.action.busy
  switch (connection.state) {
    case 'unreachable':
      return (
        <div className="grid gap-2 text-sm text-fg">
          <p className="m-0">{text.unreachable}</p>
          <button type="button" className={`${BTN_LINE} w-fit`} onClick={c.reload}>{text.retry}</button>
        </div>
      )
    case 'STARTING':
      return <p className="m-0 text-sm text-dim" aria-live="polite">{text.starting}</p>
    case 'SCAN_QR_CODE':
      return (
        <div className="grid gap-3 text-sm text-fg sm:grid-cols-[auto_1fr] sm:items-start">
          <div className="grid size-64 place-items-center rounded-md border border-edge bg-white p-2">
            {c.qr ? <img src={c.qr} alt={text.qrAlt} className="size-full" /> : <span className="text-xs text-dim">{text.qrWaiting}</span>}
          </div>
          <div className="grid gap-2">
            <p className="m-0 font-semibold">{text.scan}</p>
            <ol className="m-0 grid gap-1 pl-5">
              {text.steps.map((step) => <li key={step}>{step}</li>)}
            </ol>
          </div>
        </div>
      )
    case 'WORKING':
      return (
        <div className="grid gap-2 text-sm text-fg">
          <p className="m-0 font-semibold text-success">{text.connected(connection.phone ?? '—')}</p>
          {connection.name && <p className="m-0 text-dim">{text.connectedAs(connection.name)}</p>}
          {c.asking ? (
            <div role="alertdialog" aria-label={text.confirm} className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold">{text.confirm}</span>
              <button type="button" className={DANGER} disabled={busy} onClick={() => void c.disconnect()}>{text.yes}</button>
              <button type="button" className={BTN_LINE} disabled={busy} onClick={c.keep}>{text.no}</button>
            </div>
          ) : (
            <button type="button" className={`${BTN_LINE} w-fit`} disabled={busy} onClick={c.ask}>{text.disconnect}</button>
          )}
        </div>
      )
    default:
      return (
        <div className="grid gap-2 text-sm text-fg">
          <p className="m-0 text-dim">{text.connectLead}</p>
          <button type="button" className={`${BTN_MAIN} w-fit`} disabled={busy} onClick={() => void c.connect()}>{text.connect}</button>
        </div>
      )
  }
}
