import Hero from '../components/hero/Hero'
import ServicesSection from '../components/services/ServicesSection'
import PlanCompare from '../components/pricing/PlanCompare'
import ProcessSection from '../components/process/ProcessSection'
import TrustSection from '../components/trust/TrustSection'
import SuccessStories from '../components/stories/SuccessStories'
import IndustriesSection from '../components/industries/IndustriesSection'
import FaqSection from '../components/faq/FaqSection'
import CtaBanner from '../components/cta/CtaBanner'
import { usePageMeta } from '../hooks/usePageMeta'
import { pages } from '../content/es'

/**
 * Portada: qué hacemos, cuánto cuesta (comparación de los tres caminos), quiénes somos, cómo
 * trabajamos, para quién y preguntas. Solo se deja fuera lo que ya es idéntico en otra pestaña:
 * los caminos (/servicios), la plataforma (/plataforma) y el formulario (/contacto).
 */
export default function HomePage() {
  usePageMeta({ description: pages.home.description })
  return (
    <>
      <Hero />
      <ServicesSection />
      <PlanCompare />
      <TrustSection />
      <SuccessStories />
      <ProcessSection />
      <IndustriesSection />
      <FaqSection />
      <CtaBanner />
    </>
  )
}
