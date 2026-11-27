import { memo } from 'react'
import { modularPlan, pricing, wizard, type PlanModule } from '../../content/es'
import { formatColones, modulePrice } from '../../utils/pricing'

type ModuleSwitchProps = {
  module: PlanModule
  on: boolean
  suggested: boolean
  onToggle: (id: string) => void
}

const { toggle } = modularPlan

/** Fila de un módulo con su precio mensual y un interruptor (role="switch") para activarlo. */
function ModuleSwitchBase({ module, on, suggested, onToggle }: ModuleSwitchProps) {
  const id = `mod-${module.id}`
  return (
    <div
      className={`flex items-start gap-4 rounded-md border p-4 transition-[border-color,background-color,box-shadow] duration-[160ms] ease-brand ${on ? 'border-blue bg-[rgba(47,91,255,0.04)] shadow-[0_0_0_3px_rgba(47,91,255,0.12)]' : 'border-line bg-white hover:border-[#a1a1aa]'}`}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor={id} className="cursor-pointer font-semibold text-ink">
            {module.name}
          </label>
          {suggested && (
            <span className="rounded-full bg-mist px-2 py-0.5 text-[0.65rem] font-bold tracking-[0.1em] text-blue-strong uppercase">
              {toggle.suggested}
            </span>
          )}
        </div>
        <p id={`${id}-desc`} className="text-[0.85rem] leading-snug text-muted">
          {module.summary}
        </p>
        <details className="group/ex text-[0.85rem]">
          <summary className="w-fit cursor-pointer list-none font-semibold text-blue-strong hover:underline [&::-webkit-details-marker]:hidden">
            <span
              aria-hidden="true"
              className="mr-1 inline-block transition-transform duration-[160ms] group-open/ex:rotate-90"
            >
              ›
            </span>
            {wizard.example}
          </summary>
          <p className="mt-1.5 rounded-sm border-l-2 border-blue bg-mist px-3 py-2 leading-snug text-ink animate-[fade-in_200ms_ease-out_both]">
            {module.example}
          </p>
        </details>
        <p className="text-[0.85rem] font-semibold text-ink">
          + {formatColones(modulePrice(module.id))}{' '}
          <span className="font-normal text-muted">{pricing.perMonth}</span>
        </p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={on}
        aria-describedby={`${id}-desc`}
        onClick={() => onToggle(module.id)}
        className={`relative mt-0.5 h-7 w-12 shrink-0 cursor-pointer rounded-full transition-colors duration-[200ms] ease-brand ${on ? 'bg-blue' : 'bg-[#d4d4d8]'}`}
      >
        <span className="sr-only">{on ? toggle.on : toggle.off}</span>
        <span
          aria-hidden="true"
          className={`absolute top-1 left-1 size-5 rounded-full bg-white shadow transition-transform duration-[200ms] ease-brand ${on ? 'translate-x-5' : ''}`}
        />
      </button>
    </div>
  )
}

const ModuleSwitch = memo(ModuleSwitchBase)
export default ModuleSwitch
