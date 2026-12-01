import Button from '../ui/Button'
import SectionHeading from '../ui/SectionHeading'
import { PATHS } from '../../routing/paths'
import { formatColones, startingPrice } from '../../utils/pricing'
import { paths, planCompare, type PathCard } from '../../content/es'

const LINKS: Record<PathCard['id'], string> = {
  blanca: PATHS.blankPreview,
  modular: PATHS.modularPlan,
  medida: PATHS.customIdea,
}

/** Mini ilustración de cada camino, para reconocerlos de un vistazo. */
function PathIcon({ id }: { id: PathCard['id'] }) {
  if (id === 'blanca')
    return (
      <span aria-hidden="true" className="flex h-16 w-24 flex-col overflow-hidden rounded-md border border-line bg-white">
        <span className="h-3 border-b border-line" />
        <span className="h-6 bg-blue" />
        <span className="flex flex-1 gap-1 p-1"><span className="flex-1 rounded-sm bg-mist" /><span className="flex-1 rounded-sm bg-mist" /><span className="flex-1 rounded-sm bg-mist" /></span>
      </span>
    )
  if (id === 'modular')
    return (
      <span aria-hidden="true" className="grid h-16 w-24 grid-cols-[35%_1fr] overflow-hidden rounded-md border border-line">
        <span className="flex flex-col gap-1 bg-ink p-1"><span className="h-1.5 rounded-sm bg-blue" /><span className="h-1.5 rounded-sm bg-white/20" /><span className="h-1.5 rounded-sm bg-white/20" /></span>
        <span className="flex items-end gap-0.5 bg-mist p-1.5"><span className="h-1/2 flex-1 bg-blue/70" /><span className="h-3/4 flex-1 bg-blue/70" /><span className="h-full flex-1 bg-blue" /></span>
      </span>
    )
  return (
    <span aria-hidden="true" className="flex h-16 w-24 items-center justify-center gap-1 rounded-md border-2 border-dashed border-blue/50 bg-[rgba(47,91,255,0.05)]">
      <span className="size-3 rounded-full border-2 border-blue" />
      <span className="h-0.5 w-3 bg-blue/50" />
      <span className="size-3 rounded-sm border-2 border-blue" />
      <span className="h-0.5 w-3 bg-blue/50" />
      <span className="size-3 rounded-full bg-blue" />
    </span>
  )
}

/** Los tres caminos para empezar: página blanca, página modular o una solución a la medida. */
export default function PathChooser({ id }: { id?: string }) {
  return (
    <section id={id} className="scroll-mt-[var(--spacing-header)] bg-mist py-24 max-[860px]:py-16" aria-labelledby="caminos-title">
      <div className="page-container flex flex-col gap-10">
        <SectionHeading id="caminos-title" eyebrow={paths.eyebrow} title={paths.title} lead={paths.lead} />
        <ul className="m-0 grid list-none grid-cols-3 gap-grid p-0 max-[960px]:grid-cols-1">
          {paths.items.map((item) => {
            const featured = item.id === 'modular'
            return (
              <li
                key={item.id}
                className={`relative flex flex-col gap-4 rounded-lg border bg-white p-7 transition-[transform,box-shadow] duration-[220ms] ease-brand hover:-translate-y-1 hover:shadow-[0_24px_60px_-30px_rgba(10,10,11,0.35)] ${featured ? 'border-blue shadow-[0_0_0_3px_rgba(47,91,255,0.15)]' : 'border-line'}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <PathIcon id={item.id} />
                  <span className={`rounded-full px-3 py-1 text-[0.72rem] font-semibold ${featured ? 'bg-blue text-white' : 'bg-mist text-ink'}`}>{item.tag}</span>
                </div>
                <h3 className="text-[1.45rem]">{item.title}</h3>
                <p className="text-muted">{item.text}</p>
                <p className="text-[0.9rem]">
                  <span className="font-semibold">{paths.bestFor}</span> {item.bestFor}
                </p>
                <div className="mt-auto flex flex-col gap-1">
                  {item.id !== 'medida' && (
                    <p className="font-display text-[1.25rem] font-bold">
                      {planCompare.from(formatColones(startingPrice(item.id)))}
                    </p>
                  )}
                  <p className="text-[0.85rem] font-semibold text-blue-strong">{item.price}</p>
                </div>
                <Button to={LINKS[item.id]} variant={featured ? 'primary' : 'secondary'} className="w-full">
                  {item.cta} →
                </Button>
              </li>
            )
          })}
        </ul>
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg bg-[linear-gradient(120deg,var(--color-ink),#1e2a78)] p-6 text-white">
          <div className="flex max-w-[680px] items-start gap-4">
            <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-md bg-[linear-gradient(135deg,var(--color-blue),#7c3aed)] font-bold">IA</span>
            <div className="flex flex-col gap-1">
              <p className="font-display text-[1.15rem] font-bold">{paths.agentsBand.title}</p>
              <p className="text-[0.9rem] text-muted-on-dark">{paths.agentsBand.text}</p>
            </div>
          </div>
          <Button to={PATHS.agents} variant="secondary" onDark>
            {paths.agentsBand.cta} →
          </Button>
        </div>
      </div>
    </section>
  )
}
