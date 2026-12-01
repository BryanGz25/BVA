import ContactSection from '../components/contact/ContactSection'
import AfterContact from '../components/contact/AfterContact'
import { usePageMeta } from '../hooks/usePageMeta'
import { pages } from '../content/es'

/** /contacto: formulario y datos directos (el título pasa a h1). */
export default function ContactPage() {
  usePageMeta({ title: pages.contact.title, description: pages.contact.description })
  return (
    <div className="bg-transparent pt-header">
      <ContactSection headingAs="h1" />
      <AfterContact />
    </div>
  )
}
