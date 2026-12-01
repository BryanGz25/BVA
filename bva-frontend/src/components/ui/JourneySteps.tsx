import { journey } from '../../content/es'

type JourneyStepsProps = {
  /** Etapa actual (0 = recibida). Sin valor, se muestra el camino completo sin marcar avance. */
  current?: number
  /** Compacta: solo título y cuándo (para el último paso de los asistentes). */
  compact?: boolean
  /** Muestra el título y la introducción de la sección. */
  withHeading?: boolean
}

/**
 * Camino del servicio, de la solicitud al acompañamiento mensual. Con `current` marca las
 * etapas completadas y la actual (en /seguimiento).
 */
export default function JourneySteps({ current, compact = false, withHeading = true }: JourneyStepsProps) {
  return (
    <section aria-label={journey.title} className="flex flex-col gap-4">
      {withHeading && (
        <div className="flex flex-col gap-1">
          <h3 className="font-display text-[1.1rem] font-bold">{journey.title}</h3>
          {!compact && <p className="text-[0.9rem] text-muted">{journey.lead}</p>}
        </div>
      )}
      <ol className="m-0 flex list-none flex-col p-0">
        {journey.steps.map((step, i) => {
          const done = current !== undefined && i < current
          const now = current === i
          const dot = done
            ? 'border-success bg-success text-white'
            : now
              ? 'border-blue bg-blue text-white ring-4 ring-[rgba(47,91,255,0.18)]'
              : 'border-line bg-white text-muted'
          return (
            <li key={step.id} className="grid grid-cols-[2rem_1fr] gap-x-3" aria-current={now ? 'step' : undefined}>
              <div className="flex flex-col items-center">
                <span className={`grid size-8 shrink-0 place-items-center rounded-full border-2 text-[0.8rem] font-bold ${dot}`}>
                  {done ? '✓' : i + 1}
                </span>
                {i < journey.steps.length - 1 && (
                  <span aria-hidden="true" className={`w-0.5 flex-1 ${done ? 'bg-success' : 'bg-line'}`} />
                )}
              </div>
              <div className={`flex flex-col gap-0.5 ${i < journey.steps.length - 1 ? 'pb-4' : ''}`}>
                <p className="flex flex-wrap items-center gap-x-2 font-semibold leading-snug">
                  {step.title}
                  {now && (
                    <span className="rounded-full bg-[rgba(47,91,255,0.1)] px-2 py-0.5 text-[0.7rem] font-semibold text-blue-strong">
                      {journey.now}
                    </span>
                  )}
                  {done && <span className="sr-only">({journey.done})</span>}
                </p>
                <p className="text-[0.8rem] font-semibold text-muted">{step.when}</p>
                {!compact && <p className="text-[0.875rem] leading-snug text-muted">{step.text}</p>}
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
