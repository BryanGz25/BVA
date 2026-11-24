import StepBusiness from './steps/StepBusiness'
import StepBrand from './steps/StepBrand'
import StepColors from './steps/StepColors'
import StepCover from './steps/StepCover'
import StepItems from './steps/StepItems'
import StepContact from './steps/StepContact'
import StepPublish from './steps/StepPublish'
import type { BlankPreviewApi } from '../../hooks/useBlankPreview'
import type { useLogoUpload } from '../../hooks/useLogoUpload'

type StepBodyProps = {
  api: BlankPreviewApi
  logo: ReturnType<typeof useLogoUpload>
  /** Error visible solo después de intentar avanzar. */
  error: string | null
}

/** Contenido del paso actual del asistente. */
export default function StepBody({ api, logo, error }: StepBodyProps) {
  const { state, stepId, actions } = api
  const common = { draft: state.draft, actions }
  switch (stepId) {
    case 'negocio':
      return <StepBusiness {...common} />
    case 'marca':
      return <StepBrand {...common} error={error} logo={logo} />
    case 'colores':
      return <StepColors {...common} />
    case 'textos':
      return <StepCover {...common} error={error} />
    case 'servicios':
      return <StepItems {...common} error={error} />
    case 'contacto':
      return <StepContact {...common} error={error} />
    default:
      return (
        <StepPublish
          {...common}
          publishState={state.publish}
          stage={state.stage}
          onPublish={api.publish}
          onWant={api.wantThisPage}
        />
      )
  }
}
