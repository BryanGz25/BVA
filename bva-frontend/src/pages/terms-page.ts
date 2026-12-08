import { ChangeDetectionStrategy, Component } from '@angular/core'
import { LegalDocument } from '../components/legal/legal-document'
import { usePageMeta } from '../hooks/usePageMeta'
import { usePublishedLegal } from '../hooks/usePublishedLegal'
import { legal, pages } from '../content/es'

@Component({
  selector: 'bva-terms-page',
  imports: [LegalDocument],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `<bva-legal-document [title]="title" [doc]="doc" [published]="published()" />`,
})
export class TermsPage {
  protected readonly title = pages.terms.title
  protected readonly doc = legal.terms
  protected readonly published = usePublishedLegal('terminos')
  constructor() {
    usePageMeta({ title: pages.terms.title, description: pages.terms.description })
  }
}
