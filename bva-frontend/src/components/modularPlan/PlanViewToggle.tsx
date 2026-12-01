import type { PlanView } from '../../hooks/useWizardUi'
import { modularPlan } from '../../content/es'

const { view: text } = modularPlan

/** Cambia la vista del plan entre el panel de administración y la página que verán sus clientes. */
export default function PlanViewToggle({ view, onChange }: { view: PlanView; onChange: (v: PlanView) => void }) {
  const options: { id: PlanView; label: string }[] = [
    { id: 'panel', label: text.panel },
    { id: 'pagina', label: text.site },
  ]
  return (
    <div role="radiogroup" aria-label={text.label} className="inline-flex self-center rounded-full border border-line bg-white p-1 shadow-sm">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={view === o.id}
          onClick={() => onChange(o.id)}
          className={`min-h-9 cursor-pointer rounded-full px-4 text-[0.85rem] font-semibold transition-colors duration-[160ms] ${view === o.id ? 'bg-ink text-white' : 'text-muted hover:text-ink'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
