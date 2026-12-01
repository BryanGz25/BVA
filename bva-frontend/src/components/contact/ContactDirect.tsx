import { memo } from 'react'
import BookingButton from './BookingButton'
import { SITE, hasWhatsapp, whatsappLabel, whatsappUrl } from '../../config/site'
import { booking, contact, layout } from '../../content/es'

const LINK = 'inline-flex min-h-8 items-center text-white underline-offset-4'

/** Correo, WhatsApp y llamada agendada, para quien prefiere no llenar el formulario. */
function ContactDirectBase() {
  return (
    <div className="mt-12 border-t border-line-dark pt-6">
      <p className="text-[0.8rem] font-bold tracking-[0.18em] text-blue-soft uppercase">{contact.directTitle}</p>
      <ul className="m-0 mt-3 flex list-none flex-col gap-2 p-0 text-muted-on-dark">
        <li>
          {layout.email}:{' '}
          <a href={`mailto:${SITE.email}`} className={LINK}>
            {SITE.email}
          </a>
        </li>
        {hasWhatsapp && (
          <li>
            {layout.whatsapp}:{' '}
            <a href={whatsappUrl()} target="_blank" rel="noopener noreferrer" className={LINK}>
              {whatsappLabel()}
            </a>
          </li>
        )}
      </ul>
      {SITE.bookingUrl && (
        <div className="mt-4 flex flex-col items-start gap-3">
          <p className="text-[0.9rem] text-muted-on-dark">{booking.text}</p>
          <BookingButton onDark />
        </div>
      )}
    </div>
  )
}

const ContactDirect = memo(ContactDirectBase)
export default ContactDirect
