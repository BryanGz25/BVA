import { useSiteLead, type SendLead } from '../../hooks/useSiteLead'
import { clientSite } from '../../content/es'
import type { SiteDemo } from '../../hooks/useSiteDemo'
import type { SiteStyle } from './siteStyles'

type SiteLeadProps = { style: SiteStyle; demo: SiteDemo; businessName: string; send?: SendLead }

const INPUT = 'min-h-11 w-full rounded-md border border-line-dark bg-ink-soft px-3 text-white placeholder:text-muted-on-dark aria-[invalid=true]:border-[#fca5a5]'

function Error({ id, text }: { id: string; text?: string }) {
  return text ? <span id={id} className="text-[0.75rem] font-semibold text-[#fca5a5]">{text}</span> : null
}

/**
 * Módulo CRM: el visitante deja sus datos y la empresa lo ve en su panel. Con `send` (sitio real)
 * la solicitud llega a la API; sin él (vista previa) el envío se simula y no sale nada.
 */
export default function SiteLead({ style, demo, businessName, send }: SiteLeadProps) {
  const text = clientSite.lead
  const lead = useSiteLead(send)
  const { values, errors } = lead
  return (
    <div className={`grid items-start gap-5 bg-ink text-white @2xl:grid-cols-2 ${style.section}`}>
      <div className="flex flex-col gap-2">
        <p className="font-(family-name:--pv-font) text-[1.6rem] font-bold">{text.title}</p>
        <p className="text-[0.9rem] text-[rgba(255,255,255,0.75)]">{text.text}</p>
      </div>
      {lead.status === 'sent' ? (
        <div role="status" className="flex flex-col gap-1 rounded-md bg-[rgba(255,255,255,0.08)] p-4 animate-[rise_320ms_var(--ease-brand)_both]">
          <p className="font-semibold">{text.sent}</p>
          {lead.code && <p className="text-[0.8rem] text-muted-on-dark">{text.code(lead.code)}</p>}
        </div>
      ) : (
        <form onSubmit={(e) => void lead.submit(e)} noValidate className="flex flex-col gap-2.5">
          <input name="name" aria-label={text.name} placeholder={text.name} value={values.name} onChange={lead.change} aria-invalid={Boolean(errors.name)} aria-describedby="lead-name-err" autoComplete="name" className={INPUT} />
          <Error id="lead-name-err" text={errors.name} />
          <input name="email" type="email" aria-label={text.email} placeholder={text.email} value={values.email} onChange={lead.change} aria-invalid={Boolean(errors.email)} aria-describedby="lead-email-err" autoComplete="email" className={INPUT} />
          <Error id="lead-email-err" text={errors.email} />
          <input name="phone" type="tel" inputMode="tel" aria-label={text.phone} placeholder={text.phone} value={values.phone} onChange={lead.change} aria-invalid={Boolean(errors.whatsapp)} aria-describedby="lead-phone-err" autoComplete="tel" className={INPUT} />
          <Error id="lead-phone-err" text={errors.whatsapp} />
          <textarea name="message" aria-label={text.message} placeholder={text.message} value={values.message} onChange={lead.change} aria-invalid={Boolean(errors.message)} aria-describedby="lead-msg-err" rows={3} className={`${INPUT} py-2`} />
          <Error id="lead-msg-err" text={errors.message} />
          <label className="flex items-start gap-2.5 text-[0.8rem] leading-snug text-[rgba(255,255,255,0.8)]">
            <input type="checkbox" name="consent" checked={values.consent} onChange={lead.change} aria-invalid={Boolean(errors.consent)} className="mt-0.5 size-4 shrink-0 accent-(--pv-accent)" />
            <span>
              {text.consent(businessName)}{' '}
              <button type="button" onClick={() => demo.openLegal('privacidad')} className="cursor-pointer text-white underline underline-offset-2">
                {text.privacyLink}
              </button>
            </span>
          </label>
          {errors.consent && <p role="alert" className="text-[0.8rem] font-semibold text-[#fca5a5]">{text.consentError}</p>}
          {lead.status === 'error' && <p role="alert" className="text-[0.8rem] font-semibold text-[#fca5a5]">{text.error}</p>}
          <button type="submit" disabled={lead.status === 'sending'} className={`min-h-11 cursor-pointer px-5 font-semibold disabled:opacity-70 ${style.buttonOnDark}`}>
            {lead.status === 'sending' ? text.sending : text.send}
          </button>
        </form>
      )}
    </div>
  )
}
