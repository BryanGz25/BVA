import type { IdeaOption } from '../../content/es'

type OptionGroupProps = {
  legend: string
  options: readonly IdeaOption[]
  /** Ids elegidos (en selección única, como mucho uno). */
  selected: readonly string[]
  onSelect: (id: string) => void
  /** Varias opciones a la vez (casillas) o una sola (botones de radio). */
  multiple?: boolean
  /** Tarjetas en dos columnas con descripción, o fichas compactas. */
  layout?: 'cards' | 'chips'
}

/**
 * Grupo de opciones del asistente de ideas, accesible como casillas o como radio según `multiple`.
 * Sirve para cualquier pregunta: las opciones salen de content/es.ts.
 */
export default function OptionGroup({ legend, options, selected, onSelect, multiple = false, layout = 'chips' }: OptionGroupProps) {
  const role = multiple ? 'checkbox' : 'radio'
  const cards = layout === 'cards'
  return (
    <fieldset className="m-0 flex flex-col gap-2.5 border-0 p-0">
      <legend className="mb-1 text-[0.9rem] font-semibold">{legend}</legend>
      <div
        role={multiple ? 'group' : 'radiogroup'}
        aria-label={legend}
        className={cards ? 'grid grid-cols-2 gap-2.5 max-[520px]:grid-cols-1' : 'flex flex-wrap gap-2'}
      >
        {options.map((option) => {
          const on = selected.includes(option.id)
          const tone = on
            ? 'border-blue bg-[rgba(47,91,255,0.08)] shadow-[0_0_0_3px_rgba(47,91,255,0.15)]'
            : 'border-line bg-white hover:border-ink'
          return (
            <button
              key={option.id}
              type="button"
              role={role}
              aria-checked={on}
              onClick={() => onSelect(option.id)}
              className={`flex cursor-pointer gap-2.5 rounded-md border text-left transition-[border-color,background-color,box-shadow,transform] duration-[160ms] ease-brand active:scale-[0.98] ${tone} ${cards ? 'items-start p-3.5' : 'min-h-10 items-center px-3.5 py-2'}`}
            >
              <span
                aria-hidden="true"
                className={`mt-0.5 grid size-5 shrink-0 place-items-center border text-[0.7rem] font-bold ${multiple ? 'rounded-sm' : 'rounded-full'} ${on ? 'border-blue bg-blue text-white' : 'border-line'}`}
              >
                {on ? '✓' : ''}
              </span>
              <span className="flex flex-col gap-0.5">
                <span className="text-[0.9rem] leading-snug font-semibold">{option.label}</span>
                {cards && option.hint && <span className="text-[0.8rem] leading-snug text-muted">{option.hint}</span>}
              </span>
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}
