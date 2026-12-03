import { Link } from 'react-router-dom'
import SectionHeading from '../ui/SectionHeading'
import { PATHS } from '../../routing/paths'
import BookingButton from './BookingButton'
import { SITE, hasWhatsapp, whatsappLabel, whatsappUrl } from '../../config/site'
import { reachUs } from '../../content/es'
import WhatsAppIcon from '../ui/WhatsAppIcon'

const CARD = 'flex flex-col gap-2 rounded-lg border border-line-dark bg-[rgba(255,255,255,0.03)] p-6'
const LINK = 'mt-auto inline-flex min-h-10 items-center font-semibold text-blue-soft underline-offset-4 hover:underline'

/**
 * «Estamos para servirle»: todas las formas de hablar con BVA en un solo lugar (WhatsApp,
 * formulario, correo y seguimiento), para que nadie se quede con dudas sin saber a quién preguntar.
 */
export default function ReachUs() {
  return (
    <section className="bg-ink py-24 text-white max-[860px]:py-16" aria-labelledby="contactenos-title">
      <div className="page-container flex flex-col gap-10">
        <SectionHeading id="contactenos-title" eyebrow={reachUs.eyebrow} title={reachUs.title} lead={reachUs.lead} onDark />
        <ul
          className={`m-0 grid list-none gap-grid p-0 max-[1100px]:grid-cols-2 max-[560px]:grid-cols-1 ${hasWhatsapp ? 'grid-cols-4' : 'grid-cols-3'}`}
        >
          {hasWhatsapp && (
            <li className={`${CARD} border-[#25D366]/50`}>
              <span aria-hidden="true" className="grid size-10 place-items-center rounded-full bg-[#25D366] text-white"><WhatsAppIcon className="size-6" /></span>
              <h3 className="text-[1.1rem]">{reachUs.whatsapp.title}</h3>
              <p className="text-[0.9rem] text-muted-on-dark">{reachUs.whatsapp.text}</p>
              <a href={whatsappUrl(reachUs.whatsappMessage)} target="_blank" rel="noopener noreferrer" className={LINK}>
                {reachUs.whatsapp.cta} · {whatsappLabel()}
              </a>
            </li>
          )}
          <li className={CARD}>
            <span aria-hidden="true" className="grid size-10 place-items-center rounded-full bg-blue text-white">✎</span>
            <h3 className="text-[1.1rem]">{reachUs.form.title}</h3>
            <p className="text-[0.9rem] text-muted-on-dark">{reachUs.form.text}</p>
            <Link to={PATHS.contact} className={LINK}>{reachUs.form.cta} →</Link>
          </li>
          <li className={CARD}>
            <span aria-hidden="true" className="grid size-10 place-items-center rounded-full bg-white text-ink">@</span>
            <h3 className="text-[1.1rem]">{reachUs.email.title}</h3>
            <p className="text-[0.9rem] text-muted-on-dark">{reachUs.email.text}</p>
            <a href={`mailto:${SITE.email}`} className={LINK}>{SITE.email}</a>
          </li>
          <li className={CARD}>
            <span aria-hidden="true" className="grid size-10 place-items-center rounded-full border border-muted-on-dark">#</span>
            <h3 className="text-[1.1rem]">{reachUs.tracking.title}</h3>
            <p className="text-[0.9rem] text-muted-on-dark">{reachUs.tracking.text}</p>
            <Link to={PATHS.tracking} className={LINK}>{reachUs.tracking.cta} →</Link>
          </li>
        </ul>
        <BookingButton onDark className="self-start" />
      </div>
    </section>
  )
}
