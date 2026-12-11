import { ChangeDetectionStrategy, Component, input } from '@angular/core'

/** Un bloque de cifras con su título: agrupa lo que se lee junto. */
@Component({
  selector: 'bva-overview-group',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-3', role: 'region', '[attr.aria-label]': 'title()' },
  template: `
    <h2 class="text-xs font-semibold tracking-wide text-dim uppercase">{{ title() }}</h2>
    <ng-content />
  `,
})
export class OverviewGroup {
  readonly title = input.required<string>()
}
