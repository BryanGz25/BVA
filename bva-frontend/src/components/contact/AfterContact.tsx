import Button from '../ui/Button'
import BookingButton from './BookingButton'
import { hasWhatsapp, whatsappUrl } from '../../config/site'
import { afterContact as text } from '../../content/es'

/** /contacto: qué pasa después de escribir, en cuánto se responde y cómo hablar ya mismo. */
export default function AfterContact() {
  return (
    <section className="bg-mist py-16" aria-labelledby="despues-title">
      <div className="page-container flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h2 id="despues-title" className="text-[1.75rem]">{text.title}</h2>
          <p className="font-semibold text-blue-strong">{text.response}</p>
        </div>
        <ol className="m-0 grid list-none grid-cols-3 gap-grid p-0 max-[860px]:grid-cols-1">
          {text.steps.map((step, index) => (
            <li key={step} className="flex gap-3 rounded-lg border border-line bg-white p-5">
              <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-blue text-[0.85rem] font-bold text-white">
                {index + 1}
              </span>
              <p className="text-[0.95rem]">{step}</p>
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap gap-3">
          {hasWhatsapp && <Button href={whatsappUrl()}>{text.whatsappCta} ↗</Button>}
          <BookingButton />
        </div>
      </div>
    </section>
  )
}
