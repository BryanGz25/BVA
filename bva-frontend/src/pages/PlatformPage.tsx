import PlatformSection from '../components/platform/PlatformSection'
import CtaBanner from '../components/cta/CtaBanner'
import { usePageMeta } from '../hooks/usePageMeta'
import { pages } from '../content/es'

/** /plataforma: la sección de la plataforma como página propia (el título pasa a h1). */
export default function PlatformPage() {
  usePageMeta({ title: pages.platform.title, description: pages.platform.description })
  return (
    // El encabezado es fijo y sólido fuera de la portada: la página deja su altura libre arriba.
    <div className="bg-ink pt-header">
      <PlatformSection headingAs="h1" />
      <CtaBanner />
    </div>
  )
}
