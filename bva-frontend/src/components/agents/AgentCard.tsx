import { memo } from 'react'
import { agents as text } from '../../content/es'
import { formatColones } from '../../utils/pricing'
import type { AgentOffer } from '../../config/agents'

const NUMBER = new Intl.NumberFormat('es-CR')
type ItemId = keyof typeof text.items

/** Tarjeta de un agente: qué hace, en qué sectores sirve, su licencia y qué incluye. */
function AgentCardBase({ agent, onWant }: { agent: AgentOffer; onWant: (name: string) => void }) {
  const item = text.items[agent.id as ItemId]
  return (
    <li className="flex flex-col gap-3 rounded-lg border border-line bg-white p-5 transition-[transform,box-shadow] duration-[220ms] ease-brand hover:-translate-y-0.5 hover:shadow-[0_20px_50px_-30px_rgba(10,10,11,0.35)]">
      <div className="flex items-start gap-3">
        <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-md bg-[linear-gradient(135deg,var(--color-blue),#7c3aed)] text-[0.9rem] font-bold text-white">
          IA
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <h3 className="text-[1.05rem] leading-tight">{item.name}</h3>
          <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
            {agent.sectors.map((s) => (
              <li key={s} className="rounded-full bg-mist px-2 py-0.5 text-[0.7rem] font-semibold text-muted">
                {text.sectors[s]}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="text-[0.9rem] leading-snug text-muted">{item.text}</p>
      <div className="mt-auto flex flex-wrap items-end justify-between gap-3 border-t border-line pt-3">
        <div className="flex flex-col">
          <span className="font-display text-[1.2rem] font-bold">
            {formatColones(agent.monthly)} <span className="text-[0.8rem] font-normal text-muted">{text.perMonth}</span>
          </span>
          <span className="text-[0.75rem] text-muted">{text.runs(NUMBER.format(agent.runs))}</span>
        </div>
        <button
          type="button"
          onClick={() => onWant(item.name)}
          className="min-h-10 cursor-pointer rounded-md border border-ink px-3 text-[0.85rem] font-semibold hover:bg-ink hover:text-white"
        >
          {text.want}
        </button>
      </div>
    </li>
  )
}

export default memo(AgentCardBase)
