import { FIELD_INPUT_CLASS } from '../ui/formClasses'
import { useProductOptions } from '../../hooks/useCrmOptions'
import { crm } from '../../content/es'
import { money, type CrmLine } from '../../utils/crm'
import { SMALL_BUTTON } from './crmClasses'

type Props = { id: string; label: string; lines: CrmLine[]; onChange: (lines: CrmLine[]) => void }

const { lines: text } = crm

/** Líneas de un pedido: producto y cantidad. El precio y el total los calcula el servidor. */
export default function CrmLinesField({ id, label, lines, onChange }: Props) {
  const products = useProductOptions()
  const update = (index: number, patch: Partial<CrmLine>) => onChange(lines.map((line, i) => (i === index ? { ...line, ...patch } : line)))
  return (
    <fieldset className="m-0 grid gap-3 border-0 p-0 sm:col-span-2">
      <legend className="mb-2 text-[0.9rem] font-semibold">{label}</legend>
      {lines.map((line, index) => (
        <div key={index} className="grid grid-cols-[1fr_5.5rem] gap-2 sm:grid-cols-[1fr_7rem_auto]">
          <select
            id={`${id}-${index}`}
            aria-label={`${text.product} ${index + 1}`}
            value={line.productId}
            onChange={(e) => update(index, { productId: e.target.value })}
            className={FIELD_INPUT_CLASS}
          >
            <option value="">{crm.choose}</option>
            {products.map((p) => (
              <option key={p.id} value={String(p.id)}>
                {String(p.name)} · {money(p.price)} · {text.stock(Number(p.stock))}
              </option>
            ))}
          </select>
          <input
            type="number"
            min="1"
            step="1"
            aria-label={`${text.quantity} ${index + 1}`}
            value={line.quantity}
            onChange={(e) => update(index, { quantity: e.target.value })}
            className={FIELD_INPUT_CLASS}
          />
          {lines.length > 1 && (
            <button type="button" onClick={() => onChange(lines.filter((_, i) => i !== index))} className={`${SMALL_BUTTON} col-span-2 sm:col-span-1`}>
              {text.remove}
            </button>
          )}
        </div>
      ))}
      <button type="button" onClick={() => onChange([...lines, { productId: '', quantity: '1' }])} className={`${SMALL_BUTTON} justify-self-start`}>
        {text.add}
      </button>
    </fieldset>
  )
}
