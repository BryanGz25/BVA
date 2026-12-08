import { ChangeDetectionStrategy, Component } from '@angular/core'
import { Skeleton } from '../components/ui/skeleton'
import { PlatformSection } from '../components/platform/platform-section'
import { CtaBanner } from '../components/cta/cta-banner'
import { usePageMeta } from '../hooks/usePageMeta'
import { pages } from '../content/es'

/** /plataforma: la sección de la plataforma como página propia (el título pasa a h1). */
@Component({
  selector: 'bva-platform-page',
  imports: [PlatformSection, CtaBanner, Skeleton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <!-- El encabezado es fijo y sólido fuera de la portada: la página deja su altura libre arriba. -->
    <div class="bg-ink pt-header">
      <bva-platform-section headingAs="h1" />
      @defer (on viewport; hydrate on viewport) {
        <div><bva-cta-banner /></div>
      } @placeholder {
        <bva-skeleton shape="banner" tone="dark" />
      }
    </div>
  `,
})
export class PlatformPage {
  constructor() {
    usePageMeta({ title: pages.platform.title, description: pages.platform.description })
  }
}
