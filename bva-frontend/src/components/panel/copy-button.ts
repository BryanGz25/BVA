import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { useCopy } from '../../hooks/useCopy'
import { panel } from '../../content/es'

/** Botón pequeño que copia un texto (un mensaje listo para enviar, por ejemplo). */
@Component({
  selector: 'bva-copy-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" (click)="c.copy()" class="cursor-pointer text-xs font-semibold text-blue-strong hover:underline dark:text-blue-soft">
      {{ c.copied() ? text.copied : text.copy }}
    </button>
  `,
})
export class CopyButton {
  readonly value = input.required<string>()
  protected readonly text = panel.agents
  protected readonly c = useCopy(() => this.value())
}
