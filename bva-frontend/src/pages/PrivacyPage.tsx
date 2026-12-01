import LegalDocument from '../components/legal/LegalDocument'
import { usePageMeta } from '../hooks/usePageMeta'
import { legal, pages } from '../content/es'

/** /privacidad: política de privacidad (Ley 8968). */
export default function PrivacyPage() {
  usePageMeta({ title: pages.privacy.title, description: pages.privacy.description })
  return <LegalDocument title={pages.privacy.title} doc={legal.privacy} />
}
