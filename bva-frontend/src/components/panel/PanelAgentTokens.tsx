import AdminCard from '../admin/AdminCard'
import PanelState from './PanelState'
import PanelTokenList from './PanelTokenList'
import { BTN_LINE, BTN_MAIN, Feedback, InputField } from '../admin/LiveUi'
import { usePanelTokens } from '../../hooks/usePanelTokens'
import type { PanelAgent } from '../../services/tenantPanelService'
import { panelExtras } from '../../content/es'

const { tokens: text } = panelExtras

/** Tokens de agente (owner o admin): crear, ver el valor una sola vez y revocar. */
export default function PanelAgentTokens({ agents }: { agents: readonly PanelAgent[] }) {
  const t = usePanelTokens()
  const usable = agents.filter((a) => a.canRun)
  const list = t.tokens.data ?? []
  return (
    <AdminCard title={text.title} lead={text.lead}>
      {t.secret && (
        <div role="alert" className="mb-4 grid gap-2 rounded-md border border-blue bg-[rgba(47,91,255,0.06)] p-4 text-sm">
          <p className="font-semibold">{text.once}</p>
          <input readOnly aria-label={text.value} value={t.secret} onFocus={(e) => e.target.select()} className="min-h-10 w-full rounded-md border border-line bg-white px-3 font-mono text-xs" />
          <div className="flex gap-2">
            <button type="button" onClick={() => void t.copy()} className={BTN_MAIN}>{t.copied ? text.copied : text.copy}</button>
            <button type="button" onClick={t.dismiss} className={BTN_LINE}>{text.dismiss}</button>
          </div>
        </div>
      )}
      <PanelState loading={t.tokens.loading && !t.tokens.data} error={t.tokens.error} empty={!t.tokens.loading && !t.tokens.error && list.length === 0} emptyText={text.empty} onRetry={t.tokens.reload} />
      <PanelTokenList tokens={list} busy={t.busy} onRevoke={t.revoke} />
      {usable.length === 0 ? (
        <p className="mt-4 text-sm text-muted">{text.noAgents}</p>
      ) : (
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            void t.create()
          }}
          className="mt-4 grid gap-3 border-t border-line pt-4"
        >
          <div className="grid gap-3 sm:grid-cols-[1fr_10rem]">
            <InputField label={text.name} value={t.form.name} onChange={(v) => t.change('name', v)} />
            <InputField label={text.days} type="number" value={t.form.days} onChange={(v) => t.change('days', v)} />
          </div>
          <fieldset>
            <legend className="mb-2 text-xs font-semibold">{text.agents}</legend>
            <div className="flex flex-wrap gap-3">
              {usable.map((a) => (
                <label key={a.code} className="flex min-h-9 items-center gap-2 text-sm">
                  <input type="checkbox" checked={t.form.agents.includes(a.code)} onChange={() => t.toggleAgent(a.code)} className="size-4 accent-blue" />
                  {a.name}
                </label>
              ))}
            </div>
          </fieldset>
          <button type="submit" disabled={t.busy} className={`${BTN_MAIN} min-h-10 justify-self-start`}>{t.busy ? text.creating : text.create}</button>
        </form>
      )}
      <div className="mt-3"><Feedback state={t.state} /></div>
    </AdminCard>
  )
}
