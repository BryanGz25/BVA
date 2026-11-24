import { memo } from 'react'
import { SITE, whatsappLabel, whatsappUrl } from '../../config/site'
import { contact } from '../../content/es'

/** Correo y WhatsApp directos, para quien prefiere no llenar el formulario. */
function ContactDirectBase() {
  return (
    <div className="mt-12 border-t border-line-dark pt-6">
      <p className="text-[0.8rem] font-bold tracking-[0.18em] text-blue-soft uppercase">{contact.directTitle}</p>
      <ul className="m-0 mt-3 flex list-none flex-col gap-2 p-0 text-muted-on-dark">
        <li>
          Correo:{' '}
          <a href={`mailto:${SITE.email}`} className="inline-flex min-h-8 items-center text-white underline-offset-4">
            {SITE.email}
          </a>
        </li>
        <li>
          WhatsApp:{' '}
          <a
            href={whatsappUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-8 items-center text-white underline-offset-4"
          >
            {whatsappLabel()}
          </a>
        </li>
      </ul>
    </div>
  )
}

const ContactDirect = memo(ContactDirectBase)
export default ContactDirect
