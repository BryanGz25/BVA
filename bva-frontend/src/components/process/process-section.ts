import { ChangeDetectionStrategy, Component, signal } from '@angular/core'
import { LazyScene } from '../three/lazy-scene'
import { SectionHeading } from '../ui/section-heading'
import { ProcessSteps } from './process-steps'
import { HOME_ANCHORS } from '../../routing/paths'
import { workProcess as content } from '../../content/es'
import type { SceneModule } from '../../lib/three/sceneModule'

/** Sección "Cómo trabajamos": modelo 3D de una web que se arma, fijo a la izquierda y pasos a la derecha. */
@Component({
  selector: 'bva-process-section',
  imports: [LazyScene, SectionHeading, ProcessSteps],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <section [id]="anchor" class="bg-[rgba(10,10,11,0.55)] py-32 text-white max-[860px]:py-24" aria-labelledby="proceso-title">
      <div class="page-container grid grid-cols-12 gap-x-grid gap-y-8">
        <div class="col-[1/span_5] max-[860px]:col-span-full">
          <bva-lazy-scene
            [loader]="loadBuildScene"
            [label]="content.sceneLabel"
            [activeStep]="activeStep()"
            className="sticky top-[max(calc(var(--spacing-header)+1rem),calc(50vh-min(35vh,280px)))] h-[min(70vh,560px)] max-[860px]:relative max-[860px]:top-0 max-[860px]:h-85"
          />
        </div>

        <div class="col-[7/span_6] max-[860px]:col-span-full min-[861px]:pb-[18vh]">
          <bva-section-heading id="proceso-title" [eyebrow]="content.eyebrow" [title]="content.title" [lead]="content.lead" [onDark]="true" />
          <bva-process-steps [steps]="content.steps" [(activeStep)]="activeStep" />
        </div>
      </div>
    </section>
  `,
})
export class ProcessSection {
  protected readonly anchor = HOME_ANCHORS.process
  protected readonly content = content
  protected readonly activeStep = signal(0)
  protected readonly loadBuildScene = () => import('../three/scenes/site-build-scene') as Promise<SceneModule>
}
