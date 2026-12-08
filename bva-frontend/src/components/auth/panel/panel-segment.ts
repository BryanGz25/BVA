import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'

/** Una parte del panel en miniatura: apagada se ve gris y tenue; al encenderse parpadea como un neón. */
@Component({
  selector: 'bva-panel-segment',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'hostClass()' },
  template: `<ng-content />`,
})
export class PanelSegment {
  readonly on = input.required<boolean>()
  readonly className = input('')
  protected readonly hostClass = computed(
    () =>
      `block transition-[opacity,filter] duration-520 ${this.on() ? 'animate-ignite motion-reduce:animate-none' : 'opacity-30 grayscale'} ${this.className()}`,
  )
}
