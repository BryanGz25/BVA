import { clientSite } from '../../content/es'
import type { SiteDemo } from '../../hooks/useSiteDemo'
import type { SiteStyle } from './siteStyles'

type LeadProps = { style: SiteStyle; demo: SiteDemo; businessName: string }

const INPUT =
  'min-h-11 rounded-md border border-line-dark bg-ink-soft px-3 text-white placeholder:text-muted-on-dark'

/** Módulo CRM: formulario para que el visitante deje sus datos (queda como cliente potencial). */
export function SiteLead({ style, demo, businessName }: LeadProps) {
  const text = clientSite.lead
  return (
    <div className={`grid items-center gap-5 bg-ink text-white @2xl:grid-cols-2 ${style.section}`}>
      <div className="flex flex-col gap-2">
        <p className="font-(family-name:--pv-font) text-[1.6rem] font-bold">{text.title}</p>
        <p className="text-[0.9rem] text-[rgba(255,255,255,0.75)]">{text.text}</p>
      </div>
      {demo.leadSent ? (
        <p
          role="status"
          className="rounded-md bg-[rgba(255,255,255,0.08)] p-4 font-semibold animate-[rise_320ms_var(--ease-brand)_both]"
        >
          {text.sent}
        </p>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            demo.sendLead()
          }}
          className="flex flex-col gap-2.5"
        >
          <input aria-label={text.name} placeholder={text.name} className={INPUT} />
          <input aria-label={text.phone} placeholder={text.phone} inputMode="tel" className={INPUT} />
          <label className="flex items-start gap-2.5 text-[0.8rem] leading-snug text-[rgba(255,255,255,0.8)]">
            <input
              type="checkbox"
              checked={demo.leadConsent}
              onChange={demo.toggleLeadConsent}
              aria-invalid={demo.leadError}
              className="mt-0.5 size-4 shrink-0 accent-(--pv-accent)"
            />
            <span>
              {text.consent(businessName)}{' '}
              <button type="button" onClick={() => demo.openLegal('privacidad')} className="cursor-pointer text-white underline underline-offset-2">
                {text.privacyLink}
              </button>
            </span>
          </label>
          {demo.leadError && (
            <p role="alert" className="text-[0.8rem] font-semibold text-[#fca5a5]">
              {text.consentError}
            </p>
          )}
          <button
            type="submit"
            className={`min-h-11 cursor-pointer px-5 font-semibold ${style.buttonOnDark}`}
          >
            {text.send}
          </button>
        </form>
      )}
    </div>
  )
}
