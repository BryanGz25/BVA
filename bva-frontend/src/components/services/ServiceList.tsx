import ServiceItem from './ServiceItem'
import type { ServiceEntry } from '../../content/es'

type ServiceListProps = { items: ServiceEntry[]; detailed?: boolean }

/** Lista de servicios. Con `detailed` muestra también los puntos de cada uno (página /servicios). */
export default function ServiceList({ items, detailed = false }: ServiceListProps) {
  return (
    <ul className="col-[6/span_7] m-0 list-none p-0 max-[860px]:col-span-full">
      {items.map((item) => (
        <ServiceItem key={item.id} item={item} detailed={detailed} />
      ))}
    </ul>
  )
}
