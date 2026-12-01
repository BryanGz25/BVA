import LegalDocument from '../components/legal/LegalDocument'
import { usePageMeta } from '../hooks/usePageMeta'
import { legal, pages } from '../content/es'

/** /terminos: términos y condiciones de contratación. */
export default function TermsPage() {
  usePageMeta({ title: pages.terms.title, description: pages.terms.description })
  return <LegalDocument title={pages.terms.title} doc={legal.terms} />
}
