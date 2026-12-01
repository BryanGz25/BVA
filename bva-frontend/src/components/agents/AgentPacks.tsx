import Button from '../ui/Button'
import { agents as text } from '../../content/es'
import { formatColones } from '../../utils/pricing'
import { packSavings, packSum } from '../../utils/agents'
import type { AgentPack } from '../../config/agents'

type ItemId = keyof typeof text.items
type PackId = keyof typeof text.packs

/** Paquetes de agentes por sector, con lo que costarían por separado y el ahorro. */
export default function AgentPacks({ packs, onWant }: { packs: readonly AgentPack[]; onWant: (name: string) => void }) {
  return (
    <ul className="m-0 grid list-none grid-cols-3 gap-grid p-0 max-[1100px]:grid-cols-2 max-[640px]:grid-cols-1">
      {packs.map((pack) => {
        const name = text.packs[pack.id as PackId]
        const all = pack.id === 'todo'
        return (
          <li
            key={pack.id}
            className={`flex flex-col gap-3 rounded-lg border p-6 ${all ? 'border-ink bg-ink text-white' : 'border-line bg-white'}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[1.2rem]">{name}</h3>
              <span className="rounded-full bg-success px-2.5 py-0.5 text-[0.72rem] font-bold text-white">
                {text.packSave(packSavings(pack))}
              </span>
            </div>
            <p className="font-display text-[1.6rem] leading-none font-extrabold">
              {formatColones(pack.price)} <span className={`text-[0.85rem] font-normal ${all ? 'text-muted-on-dark' : 'text-muted'}`}>{text.perMonth}</span>
            </p>
            <p className={`text-[0.8rem] line-through ${all ? 'text-muted-on-dark' : 'text-muted'}`}>{text.packSeparate(formatColones(packSum(pack)))}</p>
            <div className="flex flex-col gap-1.5">
              <span className={`text-[0.72rem] font-semibold tracking-[0.12em] uppercase ${all ? 'text-muted-on-dark' : 'text-muted'}`}>{text.packIncludes}</span>
              <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
                {pack.agents.map((id) => (
                  <li key={id} className={`rounded-full px-2.5 py-1 text-[0.75rem] font-semibold ${all ? 'bg-white/10' : 'bg-mist'}`}>
                    {text.items[id as ItemId]?.name ?? id}
                  </li>
                ))}
              </ul>
            </div>
            <Button onClick={() => onWant(name)} variant={all ? 'primary' : 'secondary'} onDark={all} className="mt-auto w-full">
              {text.wantPack}
            </Button>
          </li>
        )
      })}
    </ul>
  )
}
