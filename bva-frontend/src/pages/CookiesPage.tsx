import LegalDocument from '../components/legal/LegalDocument'
import StorageTable from '../components/legal/StorageTable'
import ConsentReset from '../components/legal/ConsentReset'
import { usePageMeta } from '../hooks/usePageMeta'
import { usePublishedLegal } from '../hooks/usePublishedLegal'
import { legal, pages } from '../content/es'

/** /cookies: qué guarda el sitio en el navegador, con la tabla detallada. */
export default function CookiesPage() {
  usePageMeta({ title: pages.cookies.title, description: pages.cookies.description })
  const published = usePublishedLegal('cookies')
  return (
    <LegalDocument
      published={published}
      title={pages.cookies.title}
      doc={legal.cookies}
      after={{
        sectionId: 'cuales',
        node: (
          <>
            <StorageTable />
            <ConsentReset />
          </>
        ),
      }}
    />
  )
}
