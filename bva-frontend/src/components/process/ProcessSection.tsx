import LazyScene from '../three/LazyScene'
import SectionHeading from '../ui/SectionHeading'
import ProcessSteps from './ProcessSteps'
import { useActiveStep } from '../../hooks/useActiveStep'
import { HOME_ANCHORS } from '../../routing/paths'
import { workProcess as content } from '../../content/es'

const loadBuildScene = () => import('../three/scenes/SiteBuildScene')

/** Sección "Cómo trabajamos": modelo 3D de una web que se arma, fijo a la izquierda y pasos a la derecha. */
export default function ProcessSection() {
  const { activeStep, registerStep } = useActiveStep(content.steps.length)

  return (
    <section
      id={HOME_ANCHORS.process}
      className="bg-[rgba(10,10,11,0.55)] py-32 text-white max-[860px]:py-24"
      aria-labelledby="proceso-title"
    >
      <div className="page-container grid grid-cols-12 gap-x-grid gap-y-8">
        <div className="col-[1/span_5] max-[860px]:col-[1/-1]">
          <LazyScene
            loader={loadBuildScene}
            label={content.sceneLabel}
            className="sticky top-[max(calc(var(--spacing-header)_+_1rem),calc(50vh_-_min(35vh,280px)))] h-[min(70vh,560px)] max-[860px]:relative max-[860px]:top-0 max-[860px]:h-[340px]"
            sceneProps={{ activeStep }}
          />
        </div>

        <div className="col-[7/span_6] max-[860px]:col-[1/-1] min-[861px]:pb-[18vh]">
          <SectionHeading
            id="proceso-title"
            eyebrow={content.eyebrow}
            title={content.title}
            lead={content.lead}
            onDark
          />
          <ProcessSteps steps={content.steps} activeStep={activeStep} registerStep={registerStep} />
        </div>
      </div>
    </section>
  )
}
