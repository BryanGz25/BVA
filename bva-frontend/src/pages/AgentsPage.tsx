import { Link } from 'react-router-dom'
import WizardHero from '../components/layout/WizardHero'
import SectionHeading from '../components/ui/SectionHeading'
import AgentCard from '../components/agents/AgentCard'
import AgentPacks from '../components/agents/AgentPacks'
import SavingsCalculator from '../components/agents/SavingsCalculator'
import ReachUs from '../components/contact/ReachUs'
import TourOffer from '../components/tour/TourOffer'
import GuidedTour from '../components/tour/GuidedTour'
import { FilterChips } from '../components/admin/AdminCard'
import { AGENT_SECTORS, EXTRA_RUNS_PRICE } from '../config/agents'
import { useAgentsCatalog } from '../hooks/useAgentsCatalog'
import { useGuidedTour } from '../hooks/useGuidedTour'
import { usePageMeta } from '../hooks/usePageMeta'
import { PATHS } from '../routing/paths'
import { formatColones } from '../utils/pricing'
import { agents as text, pages, tour } from '../content/es'
import type { SectorFilter } from '../utils/agents'

const SECTORS: { id: SectorFilter; label: string }[] = [
  { id: 'todos', label: text.sectors.todos },
  ...AGENT_SECTORS.map((id) => ({ id, label: text.sectors[id] })),
]

/** /servicios/agentes: membresía de agentes de IA, catálogo por sector, paquetes y uso responsable. */
export default function AgentsPage() {
  usePageMeta({ title: pages.agents.title, description: pages.agents.description })
  const { sector, setSector, list, packs, want } = useAgentsCatalog()
  const guided = useGuidedTour(tour.agents, 'bva:tour:agentes')
  return (
    <>
      <WizardHero eyebrow={text.hero.eyebrow} title={pages.agents.title} lead={text.hero.lead} badges={text.hero.badges} />
      <section className="bg-mist py-12 pb-20" aria-label={pages.agents.title}>
        <div className="page-container flex flex-col gap-10">
          <div className="max-w-[560px]">
            <TourOffer api={guided} />
          </div>
          <GuidedTour api={guided} />

          <div data-tour="membresia" className="flex flex-col gap-4">
            <h2 className="text-[1.5rem]">{text.membership.title}</h2>
            <ol className="m-0 grid list-none grid-cols-4 gap-grid p-0 max-[1100px]:grid-cols-2 max-[560px]:grid-cols-1">
              {text.membership.items.map((item, i) => (
                <li key={item.title} className="flex flex-col gap-2 rounded-lg border border-line bg-white p-5">
                  <span aria-hidden="true" className="grid size-8 place-items-center rounded-full bg-blue text-[0.85rem] font-bold text-white">{i + 1}</span>
                  <p className="font-semibold">{item.title}</p>
                  <p className="text-[0.875rem] leading-snug text-muted">
                    {typeof item.text === 'function' ? item.text(formatColones(EXTRA_RUNS_PRICE)) : item.text}
                  </p>
                </li>
              ))}
            </ol>
          </div>

          <div className="flex flex-col gap-4">
            <div data-tour="sectores" className="flex flex-wrap items-center gap-3 rounded-lg border border-line bg-white p-4">
              <span className="text-[0.8rem] font-semibold text-muted">{text.filter}</span>
              <FilterChips options={SECTORS} value={sector} onChange={setSector} label={text.filter} />
              <span aria-live="polite" className="text-[0.8rem] text-muted">{text.count(list.length)}</span>
            </div>
            <h2 className="text-[1.5rem]">{text.catalogTitle}</h2>
            <ul data-tour="catalogo" className="m-0 grid list-none grid-cols-3 gap-grid p-0 max-[1100px]:grid-cols-2 max-[640px]:grid-cols-1">
              {list.map((agent) => (
                <AgentCard key={agent.id} agent={agent} onWant={want} />
              ))}
            </ul>
          </div>

          <div data-tour="paquetes" className="flex flex-col gap-4">
            <SectionHeading id="paquetes-title" title={text.packsTitle} lead={text.packsLead} />
            <AgentPacks packs={packs} onWant={want} />
            <p className="text-[0.8rem] text-muted">{text.priceNote}</p>
          </div>

          <SavingsCalculator />

          <aside data-tour="responsable" className="flex flex-col gap-3 rounded-lg border border-[rgba(15,118,110,0.35)] bg-[rgba(15,118,110,0.06)] p-6">
            <h2 className="text-[1.3rem]">{text.responsible.title}</h2>
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {text.responsible.points.map((point) => (
                <li key={point} className="flex gap-2.5 text-[0.925rem]">
                  <span aria-hidden="true" className="font-bold text-success">✓</span>
                  {point}
                </li>
              ))}
            </ul>
            <p className="flex flex-wrap gap-4 text-[0.875rem] font-semibold">
              <Link to={PATHS.privacy} className="text-blue-strong">{text.responsible.privacy}</Link>
              <Link to={`${PATHS.terms}#ia`} className="text-blue-strong">{text.responsible.terms}</Link>
            </p>
          </aside>
        </div>
      </section>
      <ReachUs />
    </>
  )
}
