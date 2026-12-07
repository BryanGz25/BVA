import LegalDocument from '../components/legal/LegalDocument'
import { usePageMeta } from '../hooks/usePageMeta'
import { usePublishedLegal } from '../hooks/usePublishedLegal'
import { legal, pages } from '../content/es'

/** /terminos: términos y condiciones de contratación. */
export default function TermsPage() {
  usePageMeta({ title: pages.terms.title, description: pages.terms.description })
  const published = usePublishedLegal('terminos')
  return <LegalDocument title={pages.terms.title} doc={legal.terms} published={published} />
}
