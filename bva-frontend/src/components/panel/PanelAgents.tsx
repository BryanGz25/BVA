import PanelAgentStore from './PanelAgentStore'
import AdminCard from '../admin/AdminCard'
import Button from '../ui/Button'
import StatusMessage from '../ui/StatusMessage'
import PanelState from './PanelState'
import PanelAgentNotice from './PanelAgentNotice'
import PanelAgentRuns from './PanelAgentRuns'
import PanelAgentTokens from './PanelAgentTokens'
import { usePanelAgents } from '../../hooks/usePanelAgents'
import { PATHS } from '../../routing/paths'
import type { TenantRole } from '../../services/tenantPanelService'
import { panelRights } from '../../utils/tenantPanel'
import { agentStore, panel } from '../../content/es'

const { agents: text } = panel

/**
 * Agentes de IA de la empresa con datos reales: cuáles tiene con licencia, la bitácora (con la
 * aprobación de lo que quedó en revisión), los tokens para automatizaciones (owner o admin) y,
 * si BVA configuró la IA, probar un agente.
 */
export default function PanelAgents({
  role,
  modules,
  company,
}: {
  role: TenantRole
  modules: readonly string[]
  company: string
}) {
  const a = usePanelAgents()
  const licensed = a.agents.filter((x) => x.licensed)
  return (
    <div className="grid gap-6">
      {role !== 'agent' && <PanelAgentStore role={role} company={company} onChange={a.reload} />}
      <AdminCard title={text.title} lead={a.configured ? text.lead : text.notConfigured}>
        <PanelState
          loading={a.loading}
          error={a.error}
          empty={!a.loading && !a.error && a.agents.length === 0}
          emptyText={text.empty}
          onRetry={a.reload}
        />
        {!a.loading && !a.error && (
          <>
            {licensed.length === 0 && a.agents.length > 0 && (
              <PanelAgentNotice moduleOn={modules.includes('ai_agents')} company={company} />
            )}
            <p className="mb-3 text-sm text-dim">{text.count(licensed.length, a.agents.length)}</p>
            <ul className="m-0 grid list-none gap-3 p-0 md:grid-cols-2">
              {a.agents.map((agent) => (
                <li
                  key={agent.code}
                  className={`flex flex-col gap-2 rounded-md border p-4 ${agent.licensed ? 'border-blue bg-[rgba(47,91,255,0.04)]' : 'border-edge'}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-semibold">{agent.name}</span>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${agent.licensed ? 'bg-blue text-white' : 'bg-subtle text-dim'}`}
                    >
                      {agent.licensed ? text.licensed : text.notLicensed}
                    </span>
                  </div>
                  <p className="text-sm leading-snug text-dim">{agent.description}</p>
                  {agent.canRun && a.configured && (
                    <button
                      type="button"
                      onClick={() => a.openTry(agent)}
                      aria-expanded={a.open === agent.slug}
                      className="self-start cursor-pointer text-sm font-semibold text-blue-strong dark:text-blue-soft hover:underline"
                    >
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
                      className="flex flex-col gap-2 border-t border-edge pt-3"
                    >
                      <label htmlFor={`run-${agent.slug}`} className="text-xs font-semibold">
                        {text.input}
                      </label>
                      <textarea
                        id={`run-${agent.slug}`}
                        value={a.input}
                        onChange={(e) => a.setInput(e.target.value)}
                        rows={6}
                        spellCheck={false}
                        className="rounded-sm border border-muted-on-dark bg-surface p-2 font-mono text-xs"
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <Button type="submit" disabled={a.state.status === 'sending'}>
                          {a.state.status === 'sending' ? text.running : text.run}
                        </Button>
                        <StatusMessage
                          tone={
                            a.state.status === 'error'
                              ? 'error'
                              : a.state.status === 'ok'
                                ? 'ok'
                                : 'neutral'
                          }
                        >
                          {a.state.message}
                        </StatusMessage>
                      </div>
                    </form>
                  )}
                </li>
              ))}
            </ul>
            <div className="mt-4">
              <Button to={PATHS.agents} variant="secondary">
                {text.more}
              </Button>
            </div>
          </>
        )}
      </AdminCard>

      {a.quotaExhausted && <Button to="#agent-store">{agentStore.extra}</Button>}
      <PanelAgentRuns agents={a} role={role} />
      {panelRights(role).tokens && a.agents.length > 0 && <PanelAgentTokens agents={a.agents} />}
    </div>
  )
}
