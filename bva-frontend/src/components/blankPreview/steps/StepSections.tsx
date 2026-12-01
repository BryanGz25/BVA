import BlocksEditor from '../blocks/BlocksEditor'
import { STEP_IDS } from '../../../utils/blankPreview'
import type { StepProps } from './stepTypes'

/**
 * Paso «Secciones»: la persona arma su página por bloques (ordena, muestra u oculta, edita textos)
 * y puede probar las secciones de un plan superior cambiando de plan aquí mismo.
 */
export default function StepSections({ draft, actions }: StepProps) {
  return (
    <BlocksEditor
      blocks={draft.blocks}
      content={draft.content}
      plan={draft.plan}
      template={draft.template}
      onToggle={actions.toggleBlock}
      onMove={actions.moveBlock}
      onContent={actions.setBlockContent}
      onReset={actions.resetBlock}
      onUpgrade={actions.setPlan}
      onGoToStep={(step) => actions.goTo(STEP_IDS.indexOf(step))}
    />
  )
}
