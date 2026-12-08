import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { Button } from '../ui/button'
import { SectionHeading } from '../ui/section-heading'
import { PlatformDemo } from './demo/platform-demo'
import { FeatureList } from './feature-list'
import { HOME_ANCHORS, PATHS } from '../../routing/paths'
import { platform } from '../../content/es'

/** "Tu negocio en una sola pantalla": la plataforma funcionando de fondo, con el texto encima. */
@Component({
  selector: 'bva-platform-section',
  imports: [Button, SectionHeading, PlatformDemo, FeatureList],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <section [id]="anchor" class="relative isolate overflow-hidden bg-ink pt-32 pb-24 text-white" aria-labelledby="plataforma-title">
      <bva-platform-demo [label]="text.sceneLabel" />
      <!-- Velo: oscurece arriba y abajo para leer el texto, y deja ver la demo en el centro. -->
      <div
        class="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(10,10,11,0.96)_0%,rgba(10,10,11,0.6)_24%,rgba(10,10,11,0.08)_46%,rgba(10,10,11,0.2)_64%,rgba(10,10,11,0.97)_88%),radial-gradient(ellipse_at_center,transparent_55%,rgba(10,10,11,0.7)_100%)]"
        aria-hidden="true"
      ></div>
      <div class="page-container relative z-1 grid grid-cols-12 items-end gap-x-grid gap-y-8">
        <bva-section-heading
          [as]="headingAs()"
          id="plataforma-title"
          [eyebrow]="text.eyebrow"
          [title]="text.title"
          className="col-[1/span_6] max-[860px]:col-span-full"
          [onDark]="true"
        />
        <div class="col-[8/span_5] flex flex-col items-start gap-6 max-[860px]:col-span-full">
          <p class="text-[1.0625rem] text-muted-on-dark">{{ text.lead }}</p>
          <bva-button [to]="paths.contact" variant="secondary" [onDark]="true">{{ text.cta }}</bva-button>
        </div>
      </div>
      <!-- Hueco por donde se ve la plataforma funcionando. -->
      <div class="relative z-1 h-[clamp(320px,40vw,540px)]"></div>
      <div class="page-container relative z-1 flex flex-col gap-8">
        <p class="self-start rounded-md border border-line-dark bg-[rgba(10,10,11,0.8)] px-4 py-3 text-[0.9rem] text-muted-on-dark">
          {{ text.exampleNote }}
        </p>
        <bva-feature-list [features]="text.features" />
      </div>
    </section>
  `,
})
export class PlatformSection {
  readonly headingAs = input<'h1' | 'h2' | 'h3'>('h2')
  protected readonly text = platform
  protected readonly anchor = HOME_ANCHORS.platform
  protected readonly paths = PATHS
}
