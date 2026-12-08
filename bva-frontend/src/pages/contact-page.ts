import { ChangeDetectionStrategy, Component } from '@angular/core'
import { Skeleton } from '../components/ui/skeleton'
import { ContactSection } from '../components/contact/contact-section'
import { AfterContact } from '../components/contact/after-contact'
import { usePageMeta } from '../hooks/usePageMeta'
import { pages } from '../content/es'

/** /contacto: formulario y datos directos (el título pasa a h1). */
@Component({
  selector: 'bva-contact-page',
  imports: [ContactSection, AfterContact, Skeleton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <div class="bg-transparent pt-header">
      <bva-contact-section headingAs="h1" />
      @defer (on viewport; hydrate on viewport) {
        <div><bva-after-contact /></div>
      } @placeholder {
        <bva-skeleton tone="mist" />
      }
    </div>
  `,
})
export class ContactPage {
  constructor() {
    usePageMeta({ title: pages.contact.title, description: pages.contact.description })
  }
}
