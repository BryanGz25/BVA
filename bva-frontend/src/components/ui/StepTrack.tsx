type StepTrackProps = {
  steps: readonly { id: string; short: string }[]
  step: number
  reached: number
  onGoTo: (step: number) => void
  /** "Paso 2 de 7". */
  progressLabel: string
  /** Nombre del bloque de navegación para lectores de pantalla. */
  navLabel: string
  /** Si se puede abrir un paso (por defecto, solo los ya visitados). */
  canOpen?: (step: number) => boolean
}

/**
 * Barra de progreso y lista de pasos de un asistente. Se puede volver a cualquier paso ya
 * visitado; los que faltan aparecen punteados y deshabilitados.
 */
export default function StepTrack({ steps, step, reached, onGoTo, progressLabel, navLabel, canOpen }: StepTrackProps) {
  const percent = ((step + 1) / steps.length) * 100
  return (
    <nav aria-label={navLabel} className="flex flex-col gap-3">
      <div className="flex items-center justify-between text-[0.8rem] font-semibold text-muted">
        <span>{progressLabel}</span>
        <span aria-hidden="true">{Math.round(percent)}%</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-line" aria-hidden="true">
        <div
          className="h-full rounded-full bg-blue transition-[width] duration-[520ms] ease-brand"
          style={{ width: `${percent}%` }}
        />
      </div>
      <ol className="m-0 flex list-none flex-wrap gap-1.5 p-0">
        {steps.map((item, index) => {
          const current = index === step
          const open = canOpen ? canOpen(index) : index <= reached
          const done = index < reached && !current
          const tone = current
            ? 'bg-ink text-white'
            : open
              ? 'bg-white text-ink hover:bg-mist border-line'
              : 'bg-transparent text-muted border-dashed border-line'
          return (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => onGoTo(index)}
                disabled={!open}
                aria-current={current ? 'step' : undefined}
                className={`flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-[0.8rem] font-semibold transition-colors duration-[160ms] ease-brand disabled:cursor-not-allowed ${tone}`}
              >
                <span aria-hidden="true" className={done ? 'text-blue' : ''}>
                  {done ? '✓' : index + 1}
                </span>
                {item.short}
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
