import AdminCard from './AdminCard'
import PanelState from '../panel/PanelState'
import { BTN_LINE, BTN_MAIN, Feedback, SelectField, formatDay } from './LiveUi'
import { useAdminLicenses } from '../../hooks/useAdminTenants'
import type { Id } from '../../services/adminTenantService'
import { adminLive } from '../../content/es'

const { licenses: text } = adminLive
const MONTHS = [1, 3, 6, 12, 24, 36]

/** Licencias de agentes de la empresa, con aviso cuando el módulo y las licencias no coinciden. */
export default function LiveLicenses({ tenantId, modules }: { tenantId: Id; modules: readonly string[] }) {
  const l = useAdminLicenses(tenantId, modules.join(','))
  const list = l.data?.licenses ?? []
  const licensed = list.filter((x) => x.licensed).length
  const warning = !l.data ? '' : l.data.moduleEnabled ? (licensed === 0 ? text.moduleNoLicenses : '') : text.moduleOff
  return (
    <AdminCard title={text.title} lead={text.lead}>
      {!l.data && <PanelState loading={l.loading} error={l.error} empty={false} emptyText="" onRetry={l.reload} />}
      {l.data && (
        <div className="grid gap-3">
          {warning && <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-700">{warning}</p>}
          <div className="flex flex-wrap items-end justify-between gap-3">
            <p className="text-sm text-muted">{text.count(licensed, list.length)}</p>
            <SelectField label={text.months} value={String(l.months ?? '')} onChange={(v) => l.setMonths(v ? Number(v) : null)}>
              <option value="">{text.noEnd}</option>
              {MONTHS.map((n) => (
                <option key={n} value={n}>{text.monthsOption(n)}</option>
              ))}
            </SelectField>
          </div>
          <Feedback state={l.state} />
          <ul className="m-0 grid list-none gap-2 p-0">
            {list.map((agent) => (
              <li key={agent.code} className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line p-3 text-sm">
                <span className="flex min-w-0 flex-col">
                  <span className="font-semibold">{agent.name}</span>
                  <span className="text-xs text-muted">
                    {!agent.licensed ? text.off : agent.activeUntil ? text.until(formatDay(agent.activeUntil)) : text.forever}
                  </span>
                </span>
                <span className="flex gap-2">
                  <button type="button" disabled={l.busy} onClick={() => void l.set(agent.code, true)} aria-label={`${agent.licensed ? text.renew : text.activate} ${agent.name}`} className={agent.licensed ? BTN_LINE : BTN_MAIN}>
                    {agent.licensed ? text.renew : text.activate}
                  </button>
                  {agent.licensed && (
                    <button type="button" disabled={l.busy} onClick={() => void l.set(agent.code, false)} aria-label={`${text.end} ${agent.name}`} className={BTN_LINE}>
                      {text.end}
                    </button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </AdminCard>
  )
}
