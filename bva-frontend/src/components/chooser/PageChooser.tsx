import SectionHeading from '../ui/SectionHeading'
import ChooserResult from './ChooserResult'
import ChooserMiniBar from './ChooserMiniBar'
import { useChooser } from '../../hooks/useChooser'
import { chooser, modularPlan } from '../../content/es'

const OPTION =
  'flex cursor-pointer flex-col gap-0.5 rounded-md border px-4 py-3 text-left transition-[border-color,background-color,transform] duration-[160ms] ease-brand active:scale-[0.98]'
const on = 'border-blue bg-[rgba(47,91,255,0.16)] text-white'
const off =
  'border-line-dark bg-transparent text-muted-on-dark hover:border-muted-on-dark hover:text-white'

/**
 * "Le ayudamos a elegir": la persona marca en palabras simples qué quiere que haga su página y su
 * tipo de negocio; al lado ve al instante si le conviene la página blanca o la modular, por qué y
 * cuánto costaría. Un botón abre el asistente con todo ya elegido.
 */
export default function PageChooser() {
  const { needs, toggleNeed, business, setBusiness, recommendation, alternative, open } =
    useChooser()
  return (
    <section
      id="elegir"
      className="scroll-mt-[var(--spacing-header)] bg-ink py-24 text-white max-[860px]:py-16"
      aria-labelledby="elegir-title"
    >
      <div className="page-container flex flex-col gap-10">
        <SectionHeading
          id="elegir-title"
          eyebrow={chooser.eyebrow}
          title={chooser.title}
          lead={chooser.lead}
          onDark
        />
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(320px,420px)] items-start gap-8 max-[960px]:grid-cols-1">
          <div className="flex flex-col gap-8">
            <fieldset className="m-0 flex flex-col gap-3 border-0 p-0">
              <legend className="mb-1 font-display text-[1.15rem] font-bold">
                {chooser.needsTitle}
              </legend>
              <p className="-mt-1 text-[0.85rem] text-muted-on-dark">{chooser.needsHelp}</p>
              <div className="grid grid-cols-3 gap-2.5 max-[1100px]:grid-cols-2 max-[520px]:grid-cols-1">
                {chooser.needs.map((need) => {
                  const checked = needs.includes(need.id)
                  return (
                    <button
                      key={need.id}
                      type="button"
                      role="checkbox"
                      aria-checked={checked}
                      onClick={() => toggleNeed(need.id)}
                      className={`${OPTION} ${checked ? on : off}`}
                    >
                      <span className="flex items-center gap-2 font-semibold">
                        <span
                          aria-hidden="true"
                          className={`grid size-5 shrink-0 place-items-center rounded-sm border text-[0.7rem] ${checked ? 'border-blue bg-blue text-white' : 'border-muted-on-dark'}`}
                        >
                          {checked ? '✓' : ''}
                        </span>
                        {need.label}
                      </span>
                      <span className="pl-7 text-[0.78rem] text-muted-on-dark">{need.hint}</span>
                    </button>
                  )
                })}
              </div>
            </fieldset>

            <fieldset className="m-0 flex flex-col gap-3 border-0 p-0">
              <legend className="mb-1 font-display text-[1.15rem] font-bold">
                {chooser.businessTitle}
              </legend>
              <div
                role="radiogroup"
                aria-label={chooser.businessTitle}
                className="flex flex-wrap gap-2"
              >
                {modularPlan.businesses.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    role="radio"
                    aria-checked={business === b.id}
                    onClick={() => setBusiness(b.id)}
                    className={`min-h-10 cursor-pointer rounded-full border px-4 text-[0.85rem] font-semibold transition-colors duration-[160ms] ${business === b.id ? on : off}`}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            </fieldset>
          </div>

          <div
            id="elegir-resultado"
            className="sticky top-[calc(var(--spacing-header)+1rem)] scroll-mt-[calc(var(--spacing-header)+1rem)] max-[960px]:static"
          >
            <ChooserResult
              recommendation={recommendation}
              alternative={alternative}
              onOpen={open}
            />
          </div>
        </div>
        <ChooserMiniBar recommendation={recommendation} targetId="elegir-resultado" />
      </div>
    </section>
  )
}
