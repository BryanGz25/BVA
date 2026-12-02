import Hero from '../components/hero/Hero'
import ServicesSection from '../components/services/ServicesSection'
import ProcessSection from '../components/process/ProcessSection'
import TrustSection from '../components/trust/TrustSection'
import SuccessStories from '../components/stories/SuccessStories'
import IndustriesSection from '../components/industries/IndustriesSection'
import FaqSection from '../components/faq/FaqSection'
import CtaBanner from '../components/cta/CtaBanner'
import { usePageMeta } from '../hooks/usePageMeta'
import { pages } from '../content/es'

/**
 * Portada: solo lo que es de la portada (qué hacemos, quiénes somos, cómo trabajamos, para quién
 * y preguntas). Caminos y precios viven en /servicios, la plataforma en /plataforma y el
 * formulario en /contacto: aquí no se repiten, se llega a ellos desde el menú y el cierre.
 */
export default function HomePage() {
  usePageMeta({ description: pages.home.description })
  return (
    <>
      <Hero />
      <ServicesSection />
      <TrustSection />
      <SuccessStories />
      <ProcessSection />
      <IndustriesSection />
      <FaqSection />
      <CtaBanner />
    </>
  )
}
