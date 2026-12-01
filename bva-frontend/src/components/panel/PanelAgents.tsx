import AdminCard from '../admin/AdminCard'
import Button from '../ui/Button'
import StatusMessage from '../ui/StatusMessage'
import PanelState from './PanelState'
import { usePanelAgents } from '../../hooks/usePanelAgents'
import { PATHS } from '../../routing/paths'
import { panel } from '../../content/es'

const { agents: text } = panel
const DATE = new Intl.DateTimeFormat('es-CR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
const RESULT_TONE: Record<string, string> = {
  ok: 'bg-[rgba(15,118,110,0.12)] text-success',
  revisar: 'bg-[rgba(245,158,11,0.15)] text-[#92400e]',
  error: 'bg-[rgba(196,35,31,0.1)] text-error',
}

/**
 * Agentes de IA de la empresa con datos reales: cuáles tiene con licencia, la bitácora de lo que
 * hicieron (cada ejecución queda registrada) y, si BVA configuró la IA, probar un agente.
 */
export default function PanelAgents() {
  const a = usePanelAgents()
  const licensed = a.agents.filter((x) => x.licensed)
  return (
    <div className="grid gap-6">
      <AdminCard title={text.title} lead={a.configured ? text.lead : text.notConfigured}>
        <PanelState loading={a.loading} error={a.error} empty={!a.loading && !a.error && a.agents.length === 0} emptyText={text.empty} onRetry={a.reload} />
        {!a.loading && !a.error && (
          <>
            <p className="mb-3 text-sm text-muted">{text.count(licensed.length, a.agents.length)}</p>
            <ul className="m-0 grid list-none gap-3 p-0 md:grid-cols-2">
              {a.agents.map((agent) => (
                <li key={agent.code} className={`flex flex-col gap-2 rounded-md border p-4 ${agent.licensed ? 'border-blue bg-[rgba(47,91,255,0.04)]' : 'border-line'}`}>
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-semibold">{agent.name}</span>
                    <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${agent.licensed ? 'bg-blue text-white' : 'bg-mist text-muted'}`}>
                      {agent.licensed ? text.licensed : text.notLicensed}
                    </span>
                  </div>
                  <p className="text-sm leading-snug text-muted">{agent.description}</p>
                  {agent.canRun && a.configured && (
                    <button type="button" onClick={() => a.openTry(agent)} aria-expanded={a.open === agent.slug} className="self-start cursor-pointer text-sm font-semibold text-blue-strong hover:underline">
                      {a.open === agent.slug ? text.close : text.try}
                    </button>
                  )}
                  {a.open === agent.slug && (
                    <form
                      noValidate
                      onSubmit={(e) => {
                        e.preventDefault()
                        void a.run()
                      }}
                      className="flex flex-col gap-2 border-t border-line pt-3"
                    >
                      <label htmlFor={`run-${agent.slug}`} className="text-xs font-semibold">{text.input}</label>
                      <textarea id={`run-${agent.slug}`} value={a.input} onChange={(e) => a.setInput(e.target.value)} rows={6} spellCheck={false} className="rounded-sm border border-[#a1a1aa] bg-white p-2 font-mono text-xs" />
                      <div className="flex flex-wrap items-center gap-2">
                        <Button type="submit" disabled={a.state.status === 'sending'}>{a.state.status === 'sending' ? text.running : text.run}</Button>
                        <StatusMessage tone={a.state.status === 'error' ? 'error' : a.state.status === 'ok' ? 'ok' : 'neutral'}>{a.state.message}</StatusMessage>
                      </div>
                    </form>
                  )}
                </li>
              ))}
            </ul>
            <div className="mt-4"><Button to={PATHS.agents} variant="secondary">{text.more}</Button></div>
          </>
        )}
      </AdminCard>

      <AdminCard title={text.runsTitle} lead={text.runsLead}>
        {!a.loading && a.runs.length === 0 && <p className="text-sm text-muted">{text.noRuns}</p>}
        <ul className="m-0 grid list-none gap-2 p-0">
          {a.runs.map((r) => (
            <li key={r.id} className="grid gap-1 rounded-md border border-line p-3 text-sm sm:grid-cols-[9rem_1fr_auto] sm:items-center sm:gap-3">
              <span className="text-xs text-muted">{DATE.format(new Date(r.executedAt))}</span>
              <span className="min-w-0 break-words">
                <span className="font-semibold">{a.agents.find((x) => x.code === r.agent)?.name ?? r.agent}</span> · {r.inputSummary}
                {r.reviewReason && <span className="block text-xs text-[#92400e]">{r.reviewReason}</span>}
              </span>
              <span className={`justify-self-start rounded-full px-2.5 py-0.5 text-xs font-semibold sm:justify-self-end ${RESULT_TONE[r.result]}`}>{text.results[r.result]}</span>
            </li>
          ))}
        </ul>
      </AdminCard>
    </div>
  )
}
