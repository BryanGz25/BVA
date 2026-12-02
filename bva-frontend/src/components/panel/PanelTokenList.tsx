import { BTN_LINE, formatDay } from '../admin/LiveUi'
import type { AgentTokenView } from '../../services/panelExtrasService'
import { tokenState } from '../../utils/tenantPanel'
import { panelExtras } from '../../content/es'

const { tokens: text } = panelExtras

/** Tokens existentes: solo se muestra su prefijo; los activos se pueden revocar. */
export default function PanelTokenList({ tokens, busy, onRevoke }: { tokens: readonly AgentTokenView[]; busy: boolean; onRevoke: (id: string) => void }) {
  return (
    <ul className="m-0 grid list-none gap-2 p-0">
      {tokens.map((token) => {
        const state = tokenState(token)
        return (
          <li key={token.id} className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-edge p-3 text-sm">
            <span className="flex min-w-0 flex-col">
              <span className="font-semibold wrap-break-word">{token.name}</span>
              <span className="font-mono text-xs text-dim">bva_agt_{token.prefix}_…</span>
              <span className="text-xs text-dim">
                {token.agents.join(', ')} · {text.expires(formatDay(token.expiresAt))} ·{' '}
                {token.lastUsedAt ? text.lastUsed(formatDay(token.lastUsedAt)) : text.neverUsed}
              </span>
            </span>
            <span className="flex items-center gap-2">
              <span className="rounded-full bg-subtle px-2.5 py-0.5 text-xs font-semibold">{text[state]}</span>
              {state === 'active' && (
                <button type="button" disabled={busy} onClick={() => onRevoke(token.id)} aria-label={`${text.revoke} ${token.name}`} className={BTN_LINE}>
                  {text.revoke}
                </button>
              )}
            </span>
          </li>
        )
      })}
    </ul>
  )
}
