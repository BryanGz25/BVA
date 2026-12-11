import { ChangeDetectionStrategy, Component } from '@angular/core'
import { AdminCard } from './admin-card'
import { BTN_MAIN, Feedback } from './live-ui'
import { PanelState } from '../panel/panel-state'
import { DecorPicker } from '../decor/decor-picker'
import { useAdminDecor } from '../../hooks/useAdminDecor'
import { decor } from '../../content/es'

/** Decoración de temporada de la web de BVA (banderas en septiembre, luces en Navidad…). */
@Component({
  selector: 'bva-live-decor',
  imports: [AdminCard, Feedback, PanelState, DecorPicker],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <bva-admin-card [title]="text.admin.title" [lead]="text.admin.lead">
      @if (d.current.loading() || d.current.error()) {
        <bva-panel-state [loading]="d.current.loading()" [error]="d.current.error()" (retry)="d.current.reload()" />
      } @else {
        <form novalidate class="grid gap-4" (submit)="$event.preventDefault(); d.save()">
          <bva-decor-picker name="bva-decor" [value]="d.mode()" (changed)="d.mode.set($event)" />
          <p class="m-0 text-xs text-dim">{{ text.note }}</p>
          <p class="m-0 text-xs text-dim">{{ text.admin.ownerOnly }}</p>
          <div class="flex flex-wrap items-center gap-3">
            <button type="submit" [disabled]="d.action.busy()" [class]="main">{{ text.admin.save }}</button>
            <bva-feedback [state]="d.action.state()" />
          </div>
        </form>
      }
    </bva-admin-card>
  `,
})
export class LiveDecor {
  protected readonly text = decor
  protected readonly main = BTN_MAIN
  protected readonly d = useAdminDecor()
}
