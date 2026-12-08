import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { BlocksEditor } from '../blocks/blocks-editor'
import { STEP_IDS, type Draft } from '../../../utils/blankPreview'
import type { StepActions } from './step-types'

/**
 * Paso «Secciones»: la persona arma su página por bloques (ordena, muestra u oculta, edita textos)
 * y puede probar las secciones de un plan superior cambiando de plan aquí mismo.
 */
@Component({
  selector: 'bva-step-sections',
  imports: [BlocksEditor],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <bva-blocks-editor
      [blocks]="draft().blocks"
      [blockContent]="draft().content"
      [plan]="draft().plan"
      [template]="draft().template"
      [upgradable]="true"
      [steppable]="true"
      (toggle)="actions().toggleBlock($event)"
      (move)="actions().moveBlock($event.id, $event.dir)"
      (content)="actions().setBlockContent($event.id, $event.value)"
      (reset)="actions().resetBlock($event)"
      (upgrade)="actions().setPlan($event)"
      (goToStep)="actions().goTo(stepIndex($event))"
    />
  `,
})
export class StepSections {
  readonly draft = input.required<Draft>()
  readonly actions = input.required<StepActions>()
  protected stepIndex(step: string) {
    return STEP_IDS.indexOf(step as never)
  }
}
