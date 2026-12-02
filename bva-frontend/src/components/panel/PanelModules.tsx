import { useNavigate } from 'react-router-dom'
import Button from '../ui/Button'
import AdminCard from '../admin/AdminCard'
import { MODULE_LABELS, type ModuleKey } from '../../config/adminDemo'
import { PATHS } from '../../routing/paths'
import { panel } from '../../content/es'
import type { ContactPrefill } from '../../hooks/useBlankPreview'

const { modules: text } = panel
const ALL = Object.keys(MODULE_LABELS) as ModuleKey[]

/** Módulos activos y disponibles de la empresa, y la membresía de agentes de IA. */
export default function PanelModules({ active, company }: { active: readonly string[]; company: string }) {
  const navigate = useNavigate()
  const ask = (module: string) => {
    const prefill: ContactPrefill = { prefill: { message: text.askMessage(module, company), business: company, offering: 'modular' } }
    navigate(PATHS.contact, { state: prefill })
  }
  const agentsOn = active.includes('ai_agents')
  return (
    <div className="grid gap-6">
      <AdminCard title={text.title} lead={text.lead}>
        <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2">
          {ALL.map((key) => {
            const on = active.includes(key)
            return (
              <li key={key} className={`flex flex-col gap-3 rounded-md border p-4 ${on ? 'border-blue bg-[rgba(47,91,255,0.04)]' : 'border-edge'}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">{MODULE_LABELS[key]}</span>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${on ? 'bg-blue text-white' : 'bg-subtle text-dim'}`}>
                    {on ? text.active : text.inactive}
                  </span>
                </div>
                {!on && (
                  <button type="button" onClick={() => ask(MODULE_LABELS[key])} className="self-start cursor-pointer text-sm font-semibold text-blue-strong dark:text-blue-soft underline-offset-4 hover:underline">
                    {text.ask} →
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      </AdminCard>
      <AdminCard title={text.agentsTitle} lead={agentsOn ? text.agentsOn : text.agentsOff}>
        <Button to={PATHS.agents}>{text.agentsCta}</Button>
      </AdminCard>
    </div>
  )
}
