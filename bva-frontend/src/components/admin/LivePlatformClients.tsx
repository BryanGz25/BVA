import AdminCard, { Table } from './AdminCard'
import { BTN_MAIN, INPUT } from './LiveUi'
import { usePlatformClients } from '../../hooks/usePlatformClients'
import { adminLive } from '../../content/es'
export default function LivePlatformClients() {
  const a = usePlatformClients()
  const text = adminLive.clients
  return (
    <AdminCard title={text.title} lead={text.lead}>
      <form
        className="grid gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          void a.execute()
        }}
      >
        <label className="grid gap-1 text-sm text-fg">
          {text.days}
          <input
            className={INPUT}
            type="number"
            min={7}
            max={90}
            required
            value={a.days}
            disabled={a.busy}
            onChange={(e) => a.setDays(e.target.value)}
          />
        </label>
        <button className={`${BTN_MAIN} justify-self-start`} disabled={a.busy}>
          {a.busy ? text.busy : text.execute}
        </button>
      </form>
      {a.error && (
        <p role="alert" className="mt-4 text-error">
          {a.error}
        </p>
      )}
      {a.run && (
        <section aria-label={text.result} aria-live="polite" className="mt-4 grid gap-3 text-fg">
          <h3 className="font-semibold">{text.status[a.run.result]}</h3>
          {a.run.reviewReason && <p>{a.run.reviewReason}</p>}
          {a.run.error && (
            <p role="alert" className="text-error">
              {a.run.error}
            </p>
          )}
          {a.run.output ? (
            <>
              <p className="whitespace-pre-wrap">{a.run.output.resumen}</p>
              <Table
                paginate={false}
                head={[...text.head]}
                rows={a.run.output.clientes.map((client) => [
                  client.empresa,
                  client.riesgo,
                  client.motivo,
                  client.accion,
                ])}
              />
            </>
          ) : (
            <p>{text.noOutput}</p>
          )}
        </section>
      )}
    </AdminCard>
  )
}
