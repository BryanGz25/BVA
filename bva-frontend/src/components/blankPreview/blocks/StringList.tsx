import { blankListItem, editListItem, removeListItem } from '../../../utils/blocks'
import { blocks as text } from '../../../content/es'

type StringListProps = {
  idPrefix: string
  label: string
  items: readonly string[]
  min: number
  max: number
  onChange: (items: string[]) => void
}

const INPUT =
  'min-h-11 w-full min-w-0 rounded-sm border border-muted-on-dark bg-white px-3 py-2 text-[0.95rem] text-ink hover:border-ink focus-visible:border-blue'

/** Lista de frases cortas (puntos fuertes, leyendas de fotos) con agregar y quitar. */
export default function StringList({ idPrefix, label, items, min, max, onChange }: StringListProps) {
  return (
    <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
      <legend className="mb-1 text-[0.9rem] font-semibold">{label}</legend>
      {items.map((value, i) => (
        <div key={i} className="grid grid-cols-[1fr_auto] items-center gap-2">
          <input
            id={`${idPrefix}-${i}`}
            aria-label={`${label} ${i + 1}`}
            value={value}
            onChange={(e) => onChange(editListItem(items, i, null, e.target.value))}
            className={INPUT}
          />
          <button
            type="button"
            onClick={() => onChange(removeListItem(items, i))}
            disabled={items.length <= min}
            aria-label={text.remove(i + 1)}
            className="grid size-11 cursor-pointer place-items-center rounded-sm text-[1.25rem] text-muted hover:bg-mist hover:text-error disabled:cursor-not-allowed disabled:opacity-30"
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...items, String(blankListItem('gallery'))])}
        disabled={items.length >= max}
        className="min-h-10 cursor-pointer rounded-md border border-dashed border-muted-on-dark text-[0.85rem] font-semibold hover:border-ink hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
      >
        + {text.add} ({text.limit(items.length, max)})
      </button>
    </fieldset>
  )
}
