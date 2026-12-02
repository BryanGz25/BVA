import SectionHeading from '../ui/SectionHeading'
import ServiceList from './ServiceList'
import { HOME_ANCHORS } from '../../routing/paths'
import { services } from '../../content/es'

type ServicesSectionProps = { detailed?: boolean }

/** Sección "Qué hacemos": título fijo a la izquierda y lista de servicios a la derecha. */
export default function ServicesSection({ detailed = false }: ServicesSectionProps) {
  return (
    <section id={HOME_ANCHORS.services} className="bg-white py-32 max-[860px]:py-24" aria-labelledby="servicios-title">
      <div className="page-container grid grid-cols-12 gap-x-grid gap-y-8">
        <SectionHeading
          id="servicios-title"
          eyebrow={services.eyebrow}
          title={services.title}
          lead={services.lead}
          className="sticky top-[calc(var(--spacing-header)+2rem)] col-[1/span_4] self-start max-[860px]:static max-[860px]:col-span-full"
        />
        <ServiceList items={services.items} detailed={detailed} />
      </div>
    </section>
  )
}
