import { ChangeDetectionStrategy, Component } from '@angular/core'
import { LegalDocument } from '../components/legal/legal-document'
import { StorageTable } from '../components/legal/storage-table'
import { ConsentReset } from '../components/legal/consent-reset'
import { usePageMeta } from '../hooks/usePageMeta'
import { usePublishedLegal } from '../hooks/usePublishedLegal'
import { layout, legal, pages } from '../content/es'

/** /cookies: qué guarda el sitio en el navegador, con la tabla detallada. */
@Component({
  selector: 'bva-cookies-page',
  imports: [LegalDocument, StorageTable, ConsentReset],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <bva-legal-document [title]="title" [doc]="doc" [published]="published()" afterSectionId="cuales">
      <ng-template #after>
        @defer (on viewport; hydrate on viewport) {
          <div>
            <bva-storage-table />
            <bva-consent-reset />
          </div>
        } @placeholder {
          <div role="status" aria-busy="true" class="skeleton h-64 rounded-lg"><span class="sr-only">{{ loadingText }}</span></div>
        }
      </ng-template>
    </bva-legal-document>
  `,
})
export class CookiesPage {
  protected readonly loadingText = layout.loadingSection
  protected readonly title = pages.cookies.title
  protected readonly doc = legal.cookies
  protected readonly published = usePublishedLegal('cookies')
  constructor() {
    usePageMeta({ title: pages.cookies.title, description: pages.cookies.description })
  }
}
