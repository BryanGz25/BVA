import { ChangeDetectionStrategy, Component, input } from '@angular/core'

type Feature = { name: string; text: string }

/** Los módulos de la plataforma en cuatro columnas. */
@Component({
  selector: 'bva-feature-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <ul class="m-0 grid list-none grid-cols-4 gap-8 p-0 max-[860px]:grid-cols-2 max-[520px]:grid-cols-1">
      @for (feature of features(); track feature.name) {
        <li class="border-t-2 border-blue pt-4">
          <h3 class="text-xl font-bold">{{ feature.name }}</h3>
          <p class="mt-2 text-muted-on-dark">{{ feature.text }}</p>
        </li>
      }
    </ul>
  `,
})
export class FeatureList {
  readonly features = input.required<readonly Feature[]>()
}
