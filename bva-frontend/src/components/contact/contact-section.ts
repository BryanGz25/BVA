import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { LazyScene } from '../three/lazy-scene'
import { SectionHeading } from '../ui/section-heading'
import { VideoBackdrop } from '../ui/video-backdrop'
import { VIDEOS } from '../../config/videos'
import { ContactForm } from './contact-form'
import { ContactDirect } from './contact-direct'
import { HOME_ANCHORS } from '../../routing/paths'
import { contact } from '../../content/es'
import type { SceneModule } from '../../lib/three/sceneModule'

/** Sección de contacto: texto y datos directos a la izquierda, formulario a la derecha. */
@Component({
  selector: 'bva-contact-section',
  imports: [LazyScene, SectionHeading, VideoBackdrop, ContactForm, ContactDirect],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <section
      [id]="anchor"
      class="relative isolate overflow-hidden bg-[rgba(10,10,11,0.62)] py-32 text-white max-[960px]:py-24"
      aria-labelledby="contacto-title"
    >
      <bva-video-backdrop [video]="videos.contact" veil="left">
        <bva-lazy-scene [loader]="loadPlayField" [label]="text.sceneLabel" className="pointer-events-none absolute inset-0 z-[-1]" />
      </bva-video-backdrop>

      <div class="page-container relative z-1 grid grid-cols-12 items-start gap-x-grid gap-y-8">
        <div class="col-[1/span_5] max-[960px]:col-span-full">
          <bva-section-heading [as]="headingAs()" id="contacto-title" [eyebrow]="text.eyebrow" [title]="text.title" [lead]="text.lead" size="lg" [onDark]="true" />
          <bva-contact-direct />
        </div>
        <div class="col-[7/span_6] max-[960px]:col-span-full">
          <bva-contact-form />
        </div>
      </div>
    </section>
  `,
})
export class ContactSection {
  readonly headingAs = input<'h1' | 'h2' | 'h3'>('h2')
  protected readonly anchor = HOME_ANCHORS.contact
  protected readonly text = contact
  protected readonly videos = VIDEOS
  protected readonly loadPlayField = () => import('../three/scenes/play-field-scene') as Promise<SceneModule>
}
