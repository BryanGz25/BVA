import { ChangeDetectionStrategy, Component } from '@angular/core'
import { LegalDocument } from '../components/legal/legal-document'
import { usePageMeta } from '../hooks/usePageMeta'
import { usePublishedLegal } from '../hooks/usePublishedLegal'
import { legal, pages } from '../content/es'

@Component({
  selector: 'bva-privacy-page',
  imports: [LegalDocument],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `<bva-legal-document [title]="title" [doc]="doc" [published]="published()" />`,
})
export class PrivacyPage {
  protected readonly title = pages.privacy.title
  protected readonly doc = legal.privacy
  protected readonly published = usePublishedLegal('privacidad')
  constructor() {
    usePageMeta({ title: pages.privacy.title, description: pages.privacy.description })
  }
}
