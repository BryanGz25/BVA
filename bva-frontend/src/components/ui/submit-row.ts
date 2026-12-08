import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { Button } from './button'
import { StatusMessage } from './status-message'
import type { SubmitState } from '../../hooks/useSubmit'

/** Botón de envío con el mensaje del resultado al lado. */
@Component({
  selector: 'bva-submit-row',
  imports: [Button, StatusMessage],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'hostClass()' },
  template: `
    <bva-button type="submit" [disabled]="sending()">{{ sending() ? sendingLabel() : label() }}</bva-button>
    <bva-status-message [tone]="tone()">{{ state().message }}</bva-status-message>
  `,
})
export class SubmitRow {
  readonly state = input.required<SubmitState>()
  readonly label = input.required<string>()
  readonly sendingLabel = input.required<string>()
  readonly className = input('')
  protected readonly sending = computed(() => this.state().status === 'sending')
  protected readonly tone = computed(() => {
    const status = this.state().status
    return status === 'ok' ? 'ok' : status === 'error' ? 'error' : 'neutral'
  })
  protected readonly hostClass = computed(() => `flex flex-wrap items-center gap-3 ${this.className()}`)
}
