import SectionHeading from '../ui/SectionHeading'
import IndustryCard from './IndustryCard'
import { HOME_ANCHORS } from '../../routing/paths'
import { industries } from '../../content/es'

/** Sección "Para quién": tipos de negocio en una cuadrícula con revelado escalonado. */
export default function IndustriesSection() {
  return (
    <section id={HOME_ANCHORS.industries} className="bg-white py-32" aria-labelledby="negocios-title">
      <div className="page-container">
        <SectionHeading
          id="negocios-title"
          eyebrow={industries.eyebrow}
          title={industries.title}
          lead={industries.lead}
        />
        <ul className="m-0 mt-16 grid list-none grid-cols-3 gap-x-8 p-0 max-[860px]:grid-cols-2 max-[520px]:grid-cols-1">
          {industries.items.map((item, index) => (
            <IndustryCard key={item.name} item={item} delay={(index % 3) * 60} />
          ))}
        </ul>
      </div>
    </section>
  )
}
