import StepBusiness from './steps/StepBusiness'
import StepBrand from './steps/StepBrand'
import StepColors from './steps/StepColors'
import StepCover from './steps/StepCover'
import StepItems from './steps/StepItems'
import StepContact from './steps/StepContact'
import StepSections from './steps/StepSections'
import StepPublish from './steps/StepPublish'
import type { BlankPreviewApi } from '../../hooks/useBlankPreview'
import type { LocalImage } from '../../hooks/useLocalImage'

export type PreviewImages = { logo: LocalImage; cover: LocalImage }

type StepBodyProps = {
  api: BlankPreviewApi
  images: PreviewImages
  /** Error visible solo después de intentar avanzar. */
  error: string | null
}

/** Contenido del paso actual del asistente. */
export default function StepBody({ api, images, error }: StepBodyProps) {
  const { state, stepId, actions } = api
  const common = { draft: state.draft, actions }
  switch (stepId) {
    case 'negocio':
      return <StepBusiness {...common} />
    case 'marca':
      return <StepBrand {...common} error={error} logo={images.logo} />
    case 'colores':
      return <StepColors {...common} />
    case 'textos':
      return <StepCover {...common} error={error} cover={images.cover} />
    case 'servicios':
      return <StepItems {...common} error={error} />
    case 'secciones':
      return <StepSections {...common} />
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
