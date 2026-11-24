import { memo } from 'react'
import PlayMarker from '../ui/PlayMarker'
import type { ServiceEntry } from '../../content/es'

type ServiceItemProps = { item: ServiceEntry; detailed: boolean }

/** Un servicio: nombre, descripción, ejemplos y, si se pide, lista de detalles. */
function ServiceItemBase({ item, detailed }: ServiceItemProps) {
  return (
    <li
      id={item.id}
      className="group relative grid grid-cols-1 scroll-mt-[calc(var(--spacing-header)+1rem)] gap-2 border-t border-line py-8 pl-8 last:border-b last:border-line"
    >
      {/* Pequeño play de marca que se adelanta al pasar el cursor */}
      <PlayMarker
        tone="line"
        className="absolute top-[calc(2rem+0.55rem)] left-0 group-hover:translate-x-1.5 group-hover:text-blue"
      />
      <h3 className="text-[clamp(1.75rem,3.2vw,2.5rem)] font-bold">{item.name}</h3>
      <p className="max-w-[36rem] text-[1.0625rem]">{item.text}</p>
      <p className="text-[0.9375rem] text-muted">{item.examples}</p>
      {detailed && item.details && item.details.length > 0 && (
        <ul className="mt-3 mb-0 flex flex-col gap-1 pl-[1.1rem] text-muted">
          {item.details.map((detail) => (
            <li key={detail} className="marker:text-blue">
              {detail}
            </li>
          ))}
        </ul>
      )}
    </li>
  )
}

const ServiceItem = memo(ServiceItemBase)
export default ServiceItem
