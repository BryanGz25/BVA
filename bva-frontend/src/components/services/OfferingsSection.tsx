import OfferingCard from './OfferingCard'
import SectionHeading from '../ui/SectionHeading'
import { offerings } from '../../content/es'

/** Los dos tipos de página que ofrece BVA: la blanca (general) y la modular (a la medida). */
export default function OfferingsSection() {
  return (
    <section className="bg-white py-32 max-[860px]:py-24" aria-labelledby="tipos-title">
      <div className="page-container flex flex-col gap-12">
        <SectionHeading
          id="tipos-title"
          eyebrow={offerings.eyebrow}
          title={offerings.title}
          lead={offerings.lead}
        />
        <div className="grid grid-cols-2 gap-grid max-[860px]:grid-cols-1">
          {offerings.items.map((item, index) => (
            <OfferingCard key={item.id} item={item} featured={index === 1} />
          ))}
        </div>
      </div>
    </section>
  )
}
