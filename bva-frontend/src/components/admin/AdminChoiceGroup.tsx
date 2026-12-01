const CHIP = 'min-h-10 cursor-pointer rounded-md border px-3 text-sm font-semibold transition-colors'

/** Grupo de opciones tipo ficha del alta de empresas: una o varias marcadas. */
export default function AdminChoiceGroup<T extends string>({
  legend,
  options,
  isOn,
  onPick,
  error,
}: {
  legend: string
  options: readonly { id: T; label: string }[]
  isOn: (id: T) => boolean
  onPick: (id: T) => void
  error?: string
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            aria-pressed={isOn(o.id)}
            onClick={() => onPick(o.id)}
            className={`${CHIP} ${isOn(o.id) ? 'border-blue bg-blue text-white' : 'border-line hover:border-ink'}`}
          >
            {o.label}
          </button>
        ))}
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm text-error">
          {error}
        </p>
      )}
    </fieldset>
  )
}
