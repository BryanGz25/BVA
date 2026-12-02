type Option<T extends string> = { value: T; label: string; color?: string }

type Props<T extends string> = {
  label: string
  value: T
  options: readonly Option<T>[]
  onChange: (value: T) => void
}

/**
 * Grupo de opciones como pastillas (radio). Las flechas mueven entre opciones como en un radio
 * nativo porque cada pastilla es un <input type="radio"> real, solo que con otra apariencia.
 */
export default function ChoiceChips<T extends string>({ label, value, options, onChange }: Props<T>) {
  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
      <legend className="mb-2 text-[0.9rem] font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option.value}
            className="relative inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-line px-4 text-[0.875rem] font-semibold text-ink transition-[background-color,border-color,color] duration-[160ms] hover:border-ink has-checked:border-ink has-checked:bg-ink has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-blue"
          >
            <input
              type="radio"
              name={label}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.color && <span aria-hidden="true" className="size-2.5 rounded-full" style={{ background: option.color }} />}
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
