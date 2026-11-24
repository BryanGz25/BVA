import { memo } from 'react'

type Feature = { name: string; text: string }

function FeatureItem({ feature }: { feature: Feature }) {
  return (
    <li className="border-t-2 border-blue pt-4">
      <h3 className="text-xl font-bold">{feature.name}</h3>
      <p className="mt-2 text-muted-on-dark">{feature.text}</p>
    </li>
  )
}

/** Los módulos de la plataforma en cuatro columnas. */
function FeatureListBase({ features }: { features: Feature[] }) {
  return (
    <ul className="m-0 grid list-none grid-cols-4 gap-8 p-0 max-[860px]:grid-cols-2 max-[520px]:grid-cols-1">
      {features.map((feature) => (
        <FeatureItem key={feature.name} feature={feature} />
      ))}
    </ul>
  )
}

const FeatureList = memo(FeatureListBase)
export default FeatureList
