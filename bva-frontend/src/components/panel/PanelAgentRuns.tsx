import { useState } from 'react'
import AdminCard from '../admin/AdminCard'
import { BTN_LINE, BTN_MAIN, formatMoment } from '../admin/LiveUi'
import type { usePanelAgents } from '../../hooks/usePanelAgents'
import type { TenantRole } from '../../services/tenantPanelService'
import { panelRights } from '../../utils/tenantPanel'
import { panel, panelExtras } from '../../content/es'

const { agents: text } = panel
const { agents: extra } = panelExtras
const RESULT_TONE: Record<string, string> = {
  ok: 'bg-[rgba(15,118,110,0.12)] text-success',
  revisar: 'bg-[rgba(245,158,11,0.15)] text-[#92400e]',
  error: 'bg-[rgba(196,35,31,0.1)] text-error',
}

/** Bitácora de ejecuciones: ver el resultado (no el rol de solo lectura) y aprobar lo pendiente. */
export default function PanelAgentRuns({ agents: a, role }: { agents: ReturnType<typeof usePanelAgents>; role: TenantRole }) {
  const [shown, setShown] = useState<string | null>(null)
  const rights = panelRights(role)
  const pending = a.runs.filter((r) => r.result === 'revisar' && !r.approvedAt).length
  return (
    <AdminCard title={text.runsTitle} lead={text.runsLead}>
      {!a.loading && a.runs.length === 0 && <p className="text-sm text-dim">{text.noRuns}</p>}
      {rights.approve && pending > 0 && <p className="mb-3 text-sm font-semibold text-[#92400e]">{extra.pending(pending)}</p>}
      {a.approveError && <p role="alert" className="mb-3 text-sm text-error">{a.approveError}</p>}
      <ul className="m-0 grid list-none gap-2 p-0">
        {a.runs.map((r) => {
          const name = a.agents.find((x) => x.code === r.agent)?.name ?? r.agent
          const canSee = rights.seeOutput && r.output !== undefined && r.output !== null
          return (
            <li key={r.id} className="grid gap-1 rounded-md border border-edge p-3 text-sm sm:grid-cols-[9rem_1fr_auto] sm:items-center sm:gap-3">
              <span className="text-xs text-dim">{formatMoment(r.executedAt)}</span>
              <span className="min-w-0 wrap-break-word">
                <span className="font-semibold">{name}</span> · {r.inputSummary}
                {r.reviewReason && <span className="block text-xs text-[#92400e]">{r.reviewReason}</span>}
              </span>
              <span className="flex flex-wrap items-center gap-2 justify-self-start sm:justify-self-end">
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${RESULT_TONE[r.result]}`}>{text.results[r.result]}</span>
                {r.approvedAt && <span className="text-xs font-semibold text-success">✓ {extra.approved}</span>}
                {canSee && (
                  <button type="button" aria-expanded={shown === r.id} onClick={() => setShown(shown === r.id ? null : r.id)} className={BTN_LINE}>
                    {shown === r.id ? extra.hideOutput : extra.showOutput}
                  </button>
                )}
                {rights.approve && r.result === 'revisar' && !r.approvedAt && (
                  <button type="button" disabled={a.approving !== null} onClick={() => void a.approve(r.id)} className={BTN_MAIN}>
                    {a.approving === r.id ? extra.approving : extra.approve}
                  </button>
                )}
              </span>
              {canSee && shown === r.id && (
                <pre className="m-0 max-h-72 overflow-auto rounded-md bg-subtle p-3 text-xs wrap-break-word whitespace-pre-wrap sm:col-span-3">
                  {JSON.stringify(r.output, null, 2)}
                </pre>
              )}
            </li>
          )
        })}
      </ul>
    </AdminCard>
  )
}
