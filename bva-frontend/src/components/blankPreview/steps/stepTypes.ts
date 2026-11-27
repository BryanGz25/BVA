import type { BlankPreviewApi } from '../../../hooks/useBlankPreview'
import type { Draft } from '../../../utils/blankPreview'

/** Props comunes de cada paso del asistente: el borrador y las acciones para cambiarlo. */
export type StepProps = {
  draft: Draft
  actions: BlankPreviewApi['actions']
}
