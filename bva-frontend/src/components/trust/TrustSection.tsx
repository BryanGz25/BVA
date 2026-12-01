import Button from '../ui/Button'
import SectionHeading from '../ui/SectionHeading'
import { LEGAL, isPlaceholder } from '../../config/legal'
import { PATHS } from '../../routing/paths'
import { trust as text } from '../../content/es'

const CARD = 'flex flex-col gap-3 rounded-lg border border-line-dark bg-[rgba(255,255,255,0.03)] p-6'

function CheckList({ items }: { items: readonly string[] }) {
  return (
    <ul className="m-0 flex list-none flex-col gap-2 p-0 text-[0.95rem] text-muted-on-dark">
      {items.map((item) => (
        <li key={item} className="flex gap-2.5">
          <span aria-hidden="true" className="font-bold text-blue-soft">✓</span>
          {item}
        </li>
      ))}
    </ul>
  )
}

/** Portada: quiénes somos, prueba gratis, formas de pago y compromisos. */
export default function TrustSection() {
  // La razón social y la cédula solo se muestran cuando son reales.
  const identified = !isPlaceholder(LEGAL.company) && !isPlaceholder(LEGAL.idNumber)
  return (
    <section className="bg-ink py-24 text-white max-[860px]:py-16" aria-labelledby="confianza-title">
      <div className="page-container flex flex-col gap-10">
        <div className="flex flex-col gap-3">
          <SectionHeading id="confianza-title" eyebrow={text.eyebrow} title={text.title} lead={text.lead} onDark />
          {identified && <p className="text-[0.9rem] text-muted-on-dark">{text.legalId(LEGAL.company, LEGAL.idNumber)}</p>}
        </div>
        <ul className="m-0 grid list-none grid-cols-3 gap-grid p-0 max-[960px]:grid-cols-1">
          <li className={`${CARD} border-blue bg-[rgba(47,91,255,0.12)]`}>
            <h3 className="text-[1.45rem]">{text.trial.title}</h3>
            <p className="text-muted-on-dark">{text.trial.text}</p>
            <Button to={PATHS.blankPreview} className="mt-auto self-start">
              {text.trial.cta} →
            </Button>
          </li>
          <li className={CARD}>
            <h3 className="text-[1.2rem]">{text.payments.title}</h3>
            <CheckList items={text.payments.items} />
            <p className="mt-auto text-[0.85rem] text-muted-on-dark">{text.payments.note}</p>
          </li>
          <li className={CARD}>
            <h3 className="text-[1.2rem]">{text.promises.title}</h3>
            <CheckList items={text.promises.items} />
          </li>
        </ul>
      </div>
    </section>
  )
}
