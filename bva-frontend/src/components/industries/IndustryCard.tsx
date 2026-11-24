import { memo } from 'react'
import Reveal from '../ui/Reveal'

type IndustryCardProps = {
  item: { name: string; text: string }
  delay?: number
}

/** Un tipo de negocio con su ejemplo de automatización. */
function IndustryCardBase({ item, delay = 0 }: IndustryCardProps) {
  return (
    <Reveal as="li" delay={delay} className="border-t border-line pt-6 pb-12">
      <h3 className="text-[1.375rem] font-bold">{item.name}</h3>
      <p className="mt-2 text-muted">{item.text}</p>
    </Reveal>
  )
}

const IndustryCard = memo(IndustryCardBase)
export default IndustryCard
