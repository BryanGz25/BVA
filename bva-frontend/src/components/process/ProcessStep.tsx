import { forwardRef, memo } from 'react'

type ProcessStepProps = {
  index: number
  step: { name: string; text: string }
  active: boolean
}

/** Un paso del proceso: número, nombre y descripción. El paso activo se resalta; el resto queda tenue. */
const ProcessStep = memo(
  forwardRef<HTMLLIElement, ProcessStepProps>(function ProcessStep({ index, step, active }, ref) {
    return (
      <li
        ref={ref}
        className={`grid grid-cols-[64px_1fr] gap-4 border-t border-line-dark py-12 transition-opacity duration-[400ms] ease-brand max-[860px]:opacity-100 motion-reduce:opacity-100 ${active ? 'opacity-100' : 'opacity-[0.45]'}`}
        aria-current={active ? 'step' : undefined}
      >
        <span
          className={`pt-[0.45rem] font-display text-base font-bold transition-colors duration-[400ms] ease-brand ${active ? 'text-blue-soft' : 'text-muted-on-dark'}`}
          aria-hidden="true"
        >
          {String(index + 1).padStart(2, '0')}
        </span>
        <div>
          <h3 className="text-[clamp(1.5rem,2.6vw,2.125rem)] font-bold">{step.name}</h3>
          <p className="mt-2 max-w-[30rem] text-[1.0625rem] text-muted-on-dark">{step.text}</p>
        </div>
      </li>
    )
  }),
)

export default ProcessStep
