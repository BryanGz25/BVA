import { modularPlan } from '../../content/es'
import { formatColones, type AddOnHint as Hint } from '../../utils/pricing'

const { guide, modules } = modularPlan

/**
 * Compara el plan actual con el de un módulo más: aparece solo cuando sumar ese módulo cuesta
 * menos que su precio de lista (descuento de paquete o tope mensual), con un botón para activarlo.
 */
export default function AddOnHint({ hint, onActivate }: { hint: Hint | null; onActivate: (id: string) => void }) {
  if (!hint) return null
  const name = modules.find((m) => m.id === hint.id)?.name ?? hint.id
  return (
    <div role="status" key={hint.id} className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[rgba(15,118,110,0.3)] bg-[rgba(15,118,110,0.06)] p-4 animate-[fade-in_300ms_ease-out_both]">
      <div className="flex min-w-0 flex-[1_1_220px] flex-col gap-1">
        <p className="text-[0.875rem] font-semibold text-success">{guide.addOnTitle}</p>
        <p className="text-[0.85rem] leading-snug text-muted">
          {hint.extraPerMonth === 0
            ? guide.addOnFree(name)
            : guide.addOn(name, `+${formatColones(hint.extraPerMonth)}`, formatColones(hint.savedPerMonth))}
        </p>
      </div>
      <button
        type="button"
        onClick={() => onActivate(hint.id)}
        className="inline-flex min-h-10 cursor-pointer items-center rounded-md bg-success px-4 text-[0.85rem] font-semibold text-white transition-opacity hover:opacity-90"
      >
        {guide.addOnCta(name)}
      </button>
    </div>
  )
}
