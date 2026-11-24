import type { Ref } from 'react'
import ProcessStep from './ProcessStep'

type ProcessStepsProps = {
  steps: { name: string; text: string }[]
  activeStep: number
  registerStep: (index: number) => Ref<HTMLLIElement>
}

/** Lista ordenada de pasos; el activo se resalta según el scroll. */
export default function ProcessSteps({ steps, activeStep, registerStep }: ProcessStepsProps) {
  return (
    <ol className="m-0 mt-16 list-none p-0">
      {steps.map((step, index) => (
        <ProcessStep
          key={step.name}
          ref={registerStep(index)}
          index={index}
          step={step}
          active={index === activeStep}
        />
      ))}
    </ol>
  )
}
