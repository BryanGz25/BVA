import LegalDocument from '../components/legal/LegalDocument'
import { usePageMeta } from '../hooks/usePageMeta'
import { usePublishedLegal } from '../hooks/usePublishedLegal'
import { legal, pages } from '../content/es'

/** /privacidad: política de privacidad (Ley 8968). */
export default function PrivacyPage() {
  usePageMeta({ title: pages.privacy.title, description: pages.privacy.description })
  const published = usePublishedLegal('privacidad')
  return <LegalDocument title={pages.privacy.title} doc={legal.privacy} published={published} />
}
