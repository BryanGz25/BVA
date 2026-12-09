type Props<T extends string> = {
  label: string
  options: readonly { id: T; label: string }[]
  selected: readonly T[]
  onToggle: (id: T) => void
  /** Texto cuando no hay ninguno marcado (significa «todos»). */
  allLabel?: string
}

/** Pastillas de selección múltiple. Sin ninguna marcada y con `allLabel`, se entiende «todos». */
export default function ToggleChips<T extends string>({ label, options, selected, onToggle, allLabel }: Props<T>) {
  return (
    <fieldset className="m-0 grid gap-2 border-0 p-0">
      <legend className="mb-2 text-xs font-semibold">
        {label}
        {allLabel && selected.length === 0 && <span className="ml-2 font-normal text-dim">· {allLabel}</span>}
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = selected.includes(o.id)
          return (
            <button
              key={o.id}
              type="button"
              aria-pressed={on}
              onClick={() => onToggle(o.id)}
              className={`min-h-9 cursor-pointer rounded-full border px-3 text-xs font-semibold transition-all duration-200 ${
                on ? 'border-accent bg-accent text-accent-contrast shadow-sm' : 'border-edge bg-surface text-dim hover:border-fg/40 hover:text-fg'
              }`}
            >
              {o.label}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}
