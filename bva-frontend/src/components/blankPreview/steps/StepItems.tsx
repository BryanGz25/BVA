import TextInput from '../../ui/TextInput'
import { blankPreview } from '../../../content/es'
import { PREVIEW_LIMITS } from '../../../config/blankPreview'
import type { StepProps } from './stepTypes'

const { fields } = blankPreview
const INPUT_CLASS =
  'min-h-11 w-full min-w-0 rounded-sm border border-[#a1a1aa] bg-white px-3 py-2 text-[0.95rem] text-ink hover:border-ink focus-visible:border-blue aria-[invalid=true]:border-error'

/** Paso 5: productos o servicios con su precio (de uno a seis). */
export default function StepItems({ draft, actions, error }: StepProps & { error: string | null }) {
  const full = draft.items.length >= PREVIEW_LIMITS.maxItems
  return (
    <div className="flex flex-col gap-5">
      <TextInput
        id="pv-items-title"
        name="itemsTitle"
        label={fields.itemsTitle}
        value={draft.itemsTitle}
        onChange={(event) => actions.setField('itemsTitle', event.target.value)}
      />
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {draft.items.map((item, index) => {
          const n = index + 1
          const missing = Boolean(error) && !item.name.trim()
          return (
            <li key={index} className="grid grid-cols-[1fr_8.5rem_auto] items-center gap-2 animate-[rise_320ms_var(--ease-brand)_both] max-[420px]:grid-cols-[1fr_auto]">
              <input
                aria-label={fields.itemName(n)}
                placeholder={fields.itemName(n)}
                value={item.name}
                aria-invalid={missing}
                onChange={(event) => actions.setItem(index, { name: event.target.value })}
                className={INPUT_CLASS}
              />
              <input
                aria-label={fields.itemPrice(n)}
                placeholder="₡0"
                value={item.price}
                onChange={(event) => actions.setItem(index, { price: event.target.value })}
                className={`${INPUT_CLASS} max-[420px]:order-3 max-[420px]:col-span-2`}
              />
              <button
                type="button"
                onClick={() => actions.removeItem(index)}
                disabled={draft.items.length <= 1}
                aria-label={fields.removeItem(item.name)}
                className="grid size-11 cursor-pointer place-items-center rounded-sm text-[1.25rem] text-muted transition-colors hover:bg-mist hover:text-error disabled:cursor-not-allowed disabled:opacity-30"
              >
                <span aria-hidden="true">×</span>
              </button>
            </li>
          )
        })}
      </ul>
      {error && (
        <p role="alert" className="text-[0.875rem] text-error">
          {error}
        </p>
      )}
      <button
        type="button"
        onClick={actions.addItem}
        disabled={full}
        className="min-h-11 cursor-pointer rounded-md border border-dashed border-[#a1a1aa] text-[0.9rem] font-semibold text-ink transition-colors hover:border-ink hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
      >
        + {fields.addItem} ({draft.items.length}/{PREVIEW_LIMITS.maxItems})
      </button>
    </div>
  )
}
