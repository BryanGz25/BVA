import type { ReactNode } from 'react'
import PriceLine from './PriceLine'
import type { Billed } from '../../utils/pricing'

type PlanCardProps = {
  name: string
  tagline: string
  quote: Billed & { yearlySavings: number }
  features: readonly string[]
  badge?: string
  /** Plan destacado: fondo oscuro y borde azul. */
  featured?: boolean
  pricePrefix?: string
  children: ReactNode
}

/** Tarjeta de un plan en la tabla de precios: nombre, precio con la forma de pago, qué trae y su botón. */
export default function PlanCard({ name, tagline, quote, features, badge, featured = false, pricePrefix, children }: PlanCardProps) {
  const tone = featured ? 'border-blue bg-ink text-white shadow-[0_30px_60px_-30px_rgba(47,91,255,0.6)]' : 'border-line bg-white text-ink'
  const muted = featured ? 'text-muted-on-dark' : 'text-muted'
  return (
    <article className={`relative flex flex-col gap-5 rounded-lg border p-6 ${tone}`}>
      {badge && (
        <span className="absolute -top-3 left-6 rounded-full bg-blue px-3 py-1 text-[0.7rem] font-bold tracking-[0.08em] text-white uppercase">
          {badge}
        </span>
      )}
      <div className="flex flex-col gap-1">
        <h3 className="text-[1.5rem]">{name}</h3>
        <p className={`text-[0.9rem] ${muted}`}>{tagline}</p>
      </div>
      <div className="flex flex-col gap-1">
        {pricePrefix && <span className={`text-[0.75rem] font-semibold uppercase ${muted}`}>{pricePrefix}</span>}
        <PriceLine quote={quote} onDark={featured} />
      </div>
      <ul className="m-0 flex flex-1 list-none flex-col gap-2 p-0">
        {features.map((f) => (
          <li key={f} className="flex gap-2.5 text-[0.9rem]">
            <span aria-hidden="true" className={featured ? 'text-blue-soft' : 'text-blue'}>✓</span>
            <span className={muted}>{f}</span>
          </li>
        ))}
      </ul>
      {children}
    </article>
  )
}
