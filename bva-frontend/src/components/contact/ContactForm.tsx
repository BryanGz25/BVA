import { Link } from 'react-router-dom'
import Button from '../ui/Button'
import TextInput from '../ui/TextInput'
import TextArea from '../ui/TextArea'
import Checkbox from '../ui/Checkbox'
import StatusMessage from '../ui/StatusMessage'
import ContactSuccess from './ContactSuccess'
import PurchaseNotice from './PurchaseNotice'
import { useContactForm } from '../../hooks/useContactForm'
import { isPurchase } from '../../services/contactService'
import { PATHS } from '../../routing/paths'
import { SITE } from '../../config/site'
import { contact } from '../../content/es'

const { form: text } = contact

/**
 * Formulario de contacto. Si la persona viene de armar una página, es una solicitud de
 * contratación: muestra qué está pidiendo y exige aceptar los términos. La lógica vive en
 * useContactForm; aquí solo se muestra.
 */
export default function ContactForm() {
  const { values, errors, status, offering, result, handleChange, handleSubmit, restart } = useContactForm()
  const sending = status === 'sending'

  if (status === 'sent' && result) {
    return <ContactSuccess trackingCode={result.trackingCode} email={result.email} onAnother={restart} />
  }

  return (
    <form className="flex flex-col gap-6 rounded-lg bg-white p-[clamp(1.5rem,4vw,3rem)] text-ink" onSubmit={handleSubmit} noValidate>
      {offering && <PurchaseNotice offering={offering} />}
      <div className="grid grid-cols-2 gap-4 max-[560px]:grid-cols-1">
        <TextInput
          id="contacto-name"
          name="name"
          label={text.name}
          autoComplete="name"
          value={values.name}
          onChange={handleChange}
          error={errors.name}
          required
        />
        <TextInput
          id="contacto-email"
          name="email"
          type="email"
          label={text.email}
          autoComplete="email"
          value={values.email}
          onChange={handleChange}
          error={errors.email}
          required
        />
      </div>

      <div className="grid grid-cols-2 gap-4 max-[560px]:grid-cols-1">
        <TextInput
          id="contacto-whatsapp"
          name="whatsapp"
          type="tel"
          inputMode="tel"
          label={text.whatsapp}
          autoComplete="tel"
          value={values.whatsapp}
          onChange={handleChange}
          error={errors.whatsapp}
        />
        <TextInput
          id="contacto-business"
          name="business"
          label={text.business}
          value={values.business}
          onChange={handleChange}
        />
      </div>

      <TextArea
        id="contacto-message"
        name="message"
        label={text.message}
        value={values.message}
        onChange={handleChange}
        error={errors.message}
        required
      />

      {/* Campo trampa para bots: las personas no lo ven ni lo pueden enfocar. */}
      <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true">
        <label htmlFor="contacto-website">No llenar este campo</label>
        <input
          id="contacto-website"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={values.website}
          onChange={handleChange}
        />
      </div>

      <Checkbox
        id="contacto-consent"
        name="consent"
        label={text.consent}
        help={text.purpose}
        error={errors.consent}
        checked={values.consent}
        onChange={handleChange}
      >
        <Link to={PATHS.privacy} className="text-blue-strong underline-offset-[3px]">
          {text.privacyLink}
        </Link>
      </Checkbox>

      {isPurchase(offering) && (
        <Checkbox
          id="contacto-terms"
          name="termsAccepted"
          label={text.terms}
          help={text.termsHelp}
          error={errors.terms}
          checked={values.termsAccepted}
          onChange={handleChange}
        >
          <Link to={PATHS.terms} target="_blank" className="text-blue-strong underline-offset-[3px]">
            {text.termsLink}
          </Link>
        </Checkbox>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={sending}>
          {sending ? text.sending : offering === 'custom' ? text.submitIdea : offering ? text.submitPurchase : text.submit}
        </Button>
        <StatusMessage tone={status === 'error' ? 'error' : 'neutral'}>
          {status === 'error' ? `${text.error} También puede escribirnos a ${SITE.email}.` : ''}
        </StatusMessage>
      </div>
    </form>
  )
}
