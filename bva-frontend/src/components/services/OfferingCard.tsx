import { memo } from 'react'
import Button from '../ui/Button'
import { PATHS } from '../../routing/paths'
import type { OfferingEntry } from '../../content/es'

type OfferingCardProps = { item: OfferingEntry; featured?: boolean }

/** Página interactiva de cada tipo: vista previa de la blanca y armado del plan de la modular. */
const PREVIEW_PATHS: Readonly<Record<string, string>> = {
  blanca: PATHS.blankPreview,
  modular: PATHS.modularPlan,
}

/** Tarjeta de un tipo de página (blanca o modular): resumen, para quién es y sus puntos clave. */
function OfferingCardBase({ item, featured = false }: OfferingCardProps) {
  const previewTo = PREVIEW_PATHS[item.id]
  const tone = featured
    ? 'border-blue bg-ink text-white'
    : 'border-line bg-white text-ink'
  return (
    <article
      id={item.id}
      className={`flex scroll-mt-[calc(var(--spacing-header)+1rem)] flex-col gap-5 rounded-lg border p-8 max-[520px]:p-6 ${tone}`}
    >
      <span
        className={`w-fit rounded-full px-3 py-1 text-xs font-bold tracking-[0.14em] uppercase ${featured ? 'bg-blue text-white' : 'bg-mist text-blue-strong'}`}
      >
        {item.tag}
      </span>
      <h3 className="text-[clamp(1.75rem,3vw,2.25rem)] font-bold">{item.name}</h3>
      <p className={featured ? 'text-muted-on-dark' : 'text-muted'}>{item.summary}</p>
      <p className="text-[0.9375rem] font-semibold">{item.audience}</p>
      <ul className="m-0 flex flex-1 list-none flex-col gap-2 p-0">
        {item.points.map((point) => (
          <li key={point} className="flex gap-3">
            <span aria-hidden="true" className="mt-[0.55rem] size-1.5 shrink-0 rounded-full bg-blue" />
            <span className={featured ? 'text-muted-on-dark' : 'text-muted'}>{point}</span>
          </li>
        ))}
      </ul>
      {previewTo && item.previewCta && (
        <Button to={previewTo} className="mt-2 w-full">
          {item.previewCta}
        </Button>
      )}
      <Button
        to={PATHS.contact}
        variant={previewTo ? 'secondary' : 'primary'}
        onDark={featured}
        className={previewTo ? 'w-full' : 'mt-2 w-full'}
      >
        {item.cta}
      </Button>
    </article>
  )
}

const OfferingCard = memo(OfferingCardBase)
export default OfferingCard
