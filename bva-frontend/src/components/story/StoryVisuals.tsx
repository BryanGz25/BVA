import { story } from '../../content/es'

const { visual } = story

/**
 * Ilustraciones del recorrido, hechas con Tailwind (sin imágenes). Cada una se «arma» cuando su
 * capítulo se activa: el contenedor lleva data-active y las piezas aparecen con un retraso.
 */
const PIECE =
  'opacity-0 translate-y-3 transition-[opacity,transform] duration-[520ms] ease-brand group-data-[active=true]:translate-y-0 group-data-[active=true]:opacity-100 motion-reduce:transition-none'

export function BvaVisual() {
  const tones = ['bg-blue', 'bg-[#0f766e]', 'bg-[#7c3aed]', 'bg-ink']
  return (
    <div className="grid h-full grid-cols-2 grid-rows-2 gap-3 p-6 max-[960px]:gap-2 max-[960px]:p-3">
      {visual.services.map((name, i) => (
        <div
          key={name}
          className={`${PIECE} flex min-h-0 flex-col justify-between gap-2 rounded-lg border border-line bg-white p-4 shadow-sm max-[960px]:p-3`}
          style={{ transitionDelay: `${i * 90}ms` }}
        >
          <span aria-hidden="true" className={`size-9 shrink-0 rounded-md max-[960px]:size-6 ${tones[i]}`} />
          <span className="font-display text-[0.95rem] leading-tight font-bold max-[960px]:text-[0.8rem]">{name}</span>
        </div>
      ))}
    </div>
  )
}

export function BlankVisual() {
  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className={`${PIECE} flex items-center justify-between border-b border-line bg-white px-4 py-3`}>
        <span className="flex items-center gap-2 font-display text-[0.85rem] font-bold">
          <span aria-hidden="true" className="size-6 rounded-full bg-blue" />
          {visual.blankBrand}
        </span>
        <span aria-hidden="true" className="h-2 w-16 rounded-full bg-line" />
      </div>
      <div
        className={`${PIECE} flex flex-col gap-2 bg-[linear-gradient(135deg,var(--color-blue),#1e2a78)] px-5 py-7 text-white`}
        style={{ transitionDelay: '120ms' }}
      >
        <span className="font-display text-[1.1rem] leading-tight font-bold">{visual.blankHeadline}</span>
        <span aria-hidden="true" className="h-2 w-3/4 rounded-full bg-white/40" />
        <span className="mt-2 w-fit rounded-md bg-white px-3 py-1.5 text-[0.75rem] font-semibold text-ink">{visual.blankCta}</span>
      </div>
      <div className="grid flex-1 grid-cols-3 gap-2 bg-white p-4">
        {visual.blankItems.map((item, i) => (
          <div key={item} className={`${PIECE} flex flex-col gap-1.5 rounded-md border border-line p-2`} style={{ transitionDelay: `${240 + i * 90}ms` }}>
            <span aria-hidden="true" className="aspect-[4/3] rounded-sm bg-mist" />
            <span className="text-[0.72rem] font-semibold">{item}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function ModularVisual() {
  return (
    <div className="grid h-full grid-cols-[38%_1fr]">
      <div className="flex flex-col gap-1.5 bg-ink p-3 text-white">
        <span className="mb-2 text-[0.7rem] font-semibold tracking-[0.1em] text-muted-on-dark uppercase">{visual.panelTitle}</span>
        {visual.panelModules.map((name, i) => (
          <span
            key={name}
            className={`${PIECE} flex items-center justify-between rounded-md bg-white/5 px-2 py-1.5 text-[0.72rem]`}
            style={{ transitionDelay: `${i * 110}ms` }}
          >
            {name}
            <span aria-hidden="true" className="relative h-3.5 w-6 rounded-full bg-blue">
              <span className="absolute top-0.5 right-0.5 size-2.5 rounded-full bg-white" />
            </span>
          </span>
        ))}
      </div>
      <div className="flex flex-col gap-3 bg-mist p-4">
        <div className={`${PIECE} rounded-md bg-white p-3 shadow-sm`} style={{ transitionDelay: '300ms' }}>
          <span className="text-[0.7rem] text-muted">{visual.panelStat}</span>
          <p className="font-display text-[1.6rem] leading-none font-extrabold">12</p>
        </div>
        <div className={`${PIECE} flex flex-1 items-end gap-1.5 rounded-md bg-white p-3 shadow-sm`} style={{ transitionDelay: '400ms' }} aria-hidden="true">
          {[40, 65, 50, 85, 70, 95].map((h, i) => (
            <span key={i} className="flex-1 rounded-t-sm bg-blue/80" style={{ height: `${h}%` }} />
          ))}
        </div>
      </div>
    </div>
  )
}

export function IdeaVisual() {
  return (
    <div className="flex h-full flex-col justify-center gap-6 bg-[radial-gradient(circle_at_50%_0%,rgba(47,91,255,0.12),transparent_60%)] p-6">
      <div className="flex items-center justify-between gap-2">
        {visual.ideaNodes.map((node, i) => (
          <div key={node} className="contents">
            <span
              className={`${PIECE} rounded-lg border-2 px-3 py-2 text-center text-[0.8rem] font-bold ${i === 2 ? 'border-blue bg-blue text-white' : 'border-dashed border-blue/50 bg-white'}`}
              style={{ transitionDelay: `${i * 160}ms` }}
            >
              {node}
            </span>
            {i < visual.ideaNodes.length - 1 && <span aria-hidden="true" className={`${PIECE} h-0.5 flex-1 bg-blue/40`} style={{ transitionDelay: `${i * 160 + 80}ms` }} />}
          </div>
        ))}
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {visual.ideaKinds.map((kind, i) => (
          <span key={kind} className={`${PIECE} rounded-full border border-line bg-white px-3 py-1 text-[0.75rem] font-semibold`} style={{ transitionDelay: `${480 + i * 80}ms` }}>
            {kind}
          </span>
        ))}
      </div>
    </div>
  )
}

